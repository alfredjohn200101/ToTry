import Foundation
import Capacitor
#if canImport(FoundationModels)
import FoundationModels
#endif

/// The coach on the phone itself: Apple's on-device model, iOS 26 and later, TEXT ONLY.
///
/// WHY THIS EXISTS: on a supported iPhone a coach reply can be written without the person's words going
/// to any AI provider. Nothing handed to this plugin leaves the device through it, and it never logs a
/// prompt, a reply, or an error's text — a log is a copy, and this is the most private text in the app.
///
/// THE DEPLOYMENT TARGET STAYS 15.0, and three things make that safe:
///   · every FoundationModels use sits behind `#available(iOS 26.0, *)` — the compiler refuses an
///     unguarded one at a 15.0 target, so this is enforced rather than hoped;
///   · the class itself holds no FoundationModels-typed state, so creating it on iOS 15 (it is
///     registered on every phone) touches no FoundationModels symbol;
///   · the framework is weak-linked (`-weak_framework FoundationModels` in BOTH App configurations), so
///     dyld tolerates its absence on iOS 15-25. A strong load command would abort the launch of every
///     older phone before a line of this app ran. preflight reads the archive's load commands to prove it.
///
/// NEVER ON THE SIMULATOR. The simulator SDK ships FoundationModels and, on this Mac, would answer through
/// the Mac's own Apple Intelligence — which the owner stopped. Both methods return before touching the
/// model there, so a Debug simulator run reports "simulator" and the JS takes its ordinary fallback.
///
/// SAFETY IS NOT LOOSENED HERE. Guardrails are the default ones, always. The permissive transformations
/// mode exists for rewriting text a person supplied and must never be used to get a reply past the
/// guardrails. A guardrail refusal is an ordinary failure: the JS falls back exactly as when every
/// provider fails, and the crisis gates and the deterministic net in the JS are unchanged.
///
/// A PERSON'S TAP GOES FIRST. A call marked `background` is one nobody is waiting on (the morning sentence,
/// the weekly read). A call that is not ends it, with the code `preempted`, and takes the model.
///
/// A REJECTION CARRIES ONLY A CODE: unavailable | context | guardrail | busy | preempted | timeout | error. The
/// message is a fixed word built from the code, never the error's own text, because the JS reads
/// `err.code` and nothing else, and an error description from the model layer could quote the input.
@objc(OnDeviceAIPlugin)
public class OnDeviceAIPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "OnDeviceAIPlugin"
    public let jsName = "OnDeviceAI"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "availability", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "respond", returnType: CAPPluginReturnPromise)
    ]

    /// availability() -> { available, reason, contextSize, localeSupported }
    /// Presence of the plugin is not the answer — it is registered on iOS 15 too. Only `available === true`
    /// with a context size above 0 means the phone can write a reply.
    @objc func availability(_ call: CAPPluginCall) {
        #if targetEnvironment(simulator)
        call.resolve(OnDeviceAIPlugin.unavailableShape("simulator"))
        #else
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            call.resolve(OnDeviceAIPlugin.describe(SystemLanguageModel.default))
            return
        }
        #endif
        call.resolve(OnDeviceAIPlugin.unavailableShape("os"))
        #endif
    }

    /// respond({ system, prompt, maxTokens, timeoutMs, background })
    ///   -> { text, ms, waitedMs, maxTokens, contextSize, inputTokens?, outputTokens? }
    ///   waitedMs is how long this call waited for a background write to let go of the model.
    ///   or a rejection whose code is unavailable | context | guardrail | busy | preempted | timeout | error.
    /// History is composed into `prompt` by the JS ("Earlier in this conversation: …"); each call gets a
    /// fresh session, so nothing carries from one call to the next inside the model.
    @objc func respond(_ call: CAPPluginCall) {
        #if targetEnvironment(simulator)
        call.reject(OnDeviceOnce.word("unavailable"), "unavailable")
        #else
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            OnDeviceAIPlugin.run(call)
            return
        }
        #endif
        call.reject(OnDeviceOnce.word("unavailable"), "unavailable")
        #endif
    }

    static func unavailableShape(_ reason: String) -> [String: Any] {
        return ["available": false, "reason": reason, "contextSize": 0, "localeSupported": false]
    }
}

/// Settles one call exactly once. Two things race to finish a `respond`: the generation and the
/// deadline. Whichever claims the call first answers it; the other becomes a no-op. Without this a
/// reply that arrived a moment after the deadline would resolve a promise the JS had already given up
/// on — or, worse, reject one that had already been resolved.
final class OnDeviceOnce: @unchecked Sendable {
    private let lock = NSLock()
    private var settled = false
    private let call: CAPPluginCall

    init(_ call: CAPPluginCall) { self.call = call }

    var isSettled: Bool {
        lock.lock(); defer { lock.unlock() }
        return settled
    }

    private func claim() -> Bool {
        lock.lock(); defer { lock.unlock() }
        if settled { return false }
        settled = true
        return true
    }

    @discardableResult
    func resolve(_ data: [String: Any]) -> Bool {
        guard claim() else { return false }
        call.resolve(data)
        return true
    }

    @discardableResult
    func reject(_ code: String) -> Bool {
        guard claim() else { return false }
        call.reject(OnDeviceOnce.word(code), code)
        return true
    }

    /// The only message a rejection ever carries: a fixed word per code.
    static func word(_ code: String) -> String {
        return "on-device: " + code
    }
}

/// One generation on the phone at a time. A second call while one is still running — including one
/// that timed out and is still unwinding its cancellation — is told "busy" and takes its ordinary
/// fallback, instead of queueing behind the first inside the system and missing its own deadline too.
/// The gate opens when the generation actually ENDS, which is bounded by the reply's token cap.
/// Each entry has an id, so a generation that ended before it was registered, or after another call took
/// the gate, can neither leave a stale handle behind nor open somebody else's gate.
final class OnDeviceRunGate: @unchecked Sendable {
    static let shared = OnDeviceRunGate()
    private let lock = NSLock()
    private var running = 0
    private var lastId = 0
    private var endBackground: (() -> Void)?

    /// The id to hand back to `leave`, or nil when a generation is still running.
    func enter() -> Int? {
        lock.lock(); defer { lock.unlock() }
        if running != 0 { return nil }
        lastId += 1
        running = lastId
        endBackground = nil
        return running
    }

    /// How to end a generation nobody is waiting on. Ignored when that generation is already over.
    func registerBackground(_ id: Int, _ end: @escaping () -> Void) {
        lock.lock(); defer { lock.unlock() }
        if running == id { endBackground = end }
    }

    /// Ends the running background generation, if that is what is running. False for a person's own call.
    func preemptBackground() -> Bool {
        lock.lock()
        let end = endBackground
        endBackground = nil
        lock.unlock()
        guard let end = end else { return false }
        end()
        return true
    }

    func leave(_ id: Int) {
        lock.lock(); defer { lock.unlock() }
        if running == id {
            running = 0
            endBackground = nil
        }
    }
}

#if canImport(FoundationModels)
@available(iOS 26.0, *)
extension OnDeviceAIPlugin {
    /// Session framing around the text. A guess, not a measurement — the JS uses the same 64.
    static let framingTokens = 64
    static let replyCeiling = 1024
    static let defaultTimeoutMs = 30000
    static let maxTimeoutMs = 120000
    /// How long a person's call waits for the background write it ended to let go of the model.
    static let preemptWaitMs = 2500
    static let preemptStepMs = 50

    static func describe(_ model: SystemLanguageModel) -> [String: Any] {
        let localeOK = model.supportsLocale(Locale.current)
        var reason = ""
        switch model.availability {
        case .available:
            if !localeOK { reason = "locale" }   // an unsupported locale is unavailable, not an error
        case .unavailable(let why):
            switch why {
            case .deviceNotEligible: reason = "deviceNotEligible"
            case .appleIntelligenceNotEnabled: reason = "appleIntelligenceNotEnabled"
            case .modelNotReady: reason = "modelNotReady"
            @unknown default: reason = "unavailable"
            }
        }
        let ok = reason.isEmpty
        // contextSize is READ, never assumed: before iOS 26.4 the OS reports 4096, and later OS
        // versions may report something else.
        return ["available": ok, "reason": reason,
                "contextSize": ok ? model.contextSize : 0, "localeSupported": localeOK]
    }

    /// A whole number from the call, or nil. A non-finite value never reaches Int(), which would trap.
    static func number(_ call: CAPPluginCall, _ key: String) -> Int? {
        guard let d = call.getDouble(key), d.isFinite else { return nil }
        return Int(max(0, min(d, 1_000_000)))
    }

    static func elapsedMs(since start: DispatchTime) -> Int {
        let now = DispatchTime.now().uptimeNanoseconds
        let then = start.uptimeNanoseconds
        return now > then ? Int((now - then) / 1_000_000) : 0
    }

    static func code(for error: LanguageModelSession.GenerationError) -> String {
        switch error {
        case .exceededContextWindowSize: return "context"
        case .guardrailViolation, .refusal: return "guardrail"
        case .rateLimited, .concurrentRequests: return "busy"
        case .assetsUnavailable, .unsupportedLanguageOrLocale: return "unavailable"
        default: return "error"   // decodingFailure, unsupportedGuide, and any case added later
        }
    }

    static func run(_ call: CAPPluginCall) {
        let started = DispatchTime.now()
        let system = call.getString("system") ?? ""
        let prompt = call.getString("prompt") ?? ""
        guard !prompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            call.reject(OnDeviceOnce.word("error"), "error")
            return
        }
        let model = SystemLanguageModel(useCase: .general, guardrails: .default)
        guard (describe(model)["available"] as? Bool) == true else {
            call.reject(OnDeviceOnce.word("unavailable"), "unavailable")
            return
        }
        let gate = OnDeviceRunGate.shared
        let background = call.getBool("background") ?? false
        let entered = gate.enter()
        if entered == nil && (background || !gate.preemptBackground()) {
            call.reject(OnDeviceOnce.word("busy"), "busy")
            return
        }
        let window = model.contextSize
        let asked = number(call, "maxTokens") ?? 400
        let reply = max(16, min(asked, replyCeiling, window / 2))
        let timeoutMs = max(1000, min(number(call, "timeoutMs") ?? defaultTimeoutMs, maxTimeoutMs))
        let instructions: String? = system.isEmpty ? nil : system
        let once = OnDeviceOnce(call)

        let work = Task {
            // The write this call ended still has to unwind. The wait is inside this call's own deadline.
            var held = entered
            var waited = 0
            while held == nil && waited < preemptWaitMs && !Task.isCancelled {
                try? await Task.sleep(nanoseconds: UInt64(preemptStepMs) * 1_000_000)
                waited += preemptStepMs
                held = gate.enter()
            }
            guard let runId = held else {
                once.reject("busy")
                return
            }
            defer { gate.leave(runId) }
            let waitedMs = elapsedMs(since: started)
            var inputTokens: Int? = nil
            if #available(iOS 26.4, *) {
                // The exact fit check, where the OS offers one. Below 26.4 the JS's chars/3 estimate
                // (which over-counts on purpose) is the only check, and the model's own context error
                // is the backstop.
                var s: Int? = 0
                if !system.isEmpty { s = try? await model.tokenCount(for: Instructions(system)) }
                let p: Int? = try? await model.tokenCount(for: prompt)
                if let s = s, let p = p {
                    inputTokens = s + p
                    if s + p + reply + framingTokens > window {
                        once.reject("context")
                        return
                    }
                }
            }
            if Task.isCancelled { return }
            do {
                // One fresh session per call: no transcript carried between calls, no shared state.
                let session = LanguageModelSession(model: model, instructions: instructions)
                let response = try await session.respond(
                    to: prompt, options: GenerationOptions(maximumResponseTokens: reply))
                let text = response.content.trimmingCharacters(in: .whitespacesAndNewlines)
                guard !text.isEmpty else {
                    once.reject("error")
                    return
                }
                var out: [String: Any] = ["text": text, "ms": elapsedMs(since: started),
                                          "maxTokens": reply, "contextSize": window, "waitedMs": waitedMs]
                if let n = inputTokens { out["inputTokens"] = n }
                if #available(iOS 26.4, *), !once.isSettled {
                    if let n = try? await model.tokenCount(for: text) { out["outputTokens"] = n }
                }
                once.resolve(out)
            } catch let e as LanguageModelSession.GenerationError {
                once.reject(code(for: e))
            } catch {
                // Includes the cancellation a timeout causes — by then the deadline has already
                // answered the call, so this is a no-op.
                once.reject("error")
            }
        }

        if background, let runId = entered {
            // Answer the write first, then cancel it: cancelled first, its own error could win the race and the
            // JS would read a failure where the person simply went ahead.
            gate.registerBackground(runId) {
                once.reject("preempted")
                work.cancel()
            }
        }

        DispatchQueue.global(qos: .userInitiated).asyncAfter(deadline: .now() + .milliseconds(timeoutMs)) {
            // Only the side that settles the call cancels the work: a reply that already answered is
            // never cancelled after the fact.
            if once.reject("timeout") { work.cancel() }
        }
    }
}
#endif
