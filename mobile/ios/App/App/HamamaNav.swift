import UIKit
import WebKit
import Capacitor

// 27/12 — Transitions d'écran faites par iOS (comme Mail) au lieu du moteur web.
// L'interface (web/index.html) appelle begin() → photo de l'écran actuel posée par-dessus,
// change l'écran dessous sans animation, puis go() → photo du nouvel écran et glissade native
// (ressort UIKit, 120 images/s sur les iPhone ProMotion). Le retour par le bord gauche est un geste natif.

class HamamaViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(HamamaNavPlugin())
    }
}

@objc(HamamaNavPlugin)
public class HamamaNavPlugin: CAPPlugin, CAPBridgedPlugin, UIGestureRecognizerDelegate {
    public let identifier = "HamamaNavPlugin"
    public let jsName = "HamamaNav"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "begin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "go", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "settle", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "state", returnType: CAPPluginReturnPromise)
    ]

    private var overlay: UIView?
    private var frozen: UIView?
    private var snaps: [Int: UIView] = [:]      // photo de l'écran laissé à chaque profondeur (pour le retour au doigt)
    private var depth = 0
    private var edgeOn = false
    private var edge: UIScreenEdgePanGestureRecognizer?
    private var drag: (top: UIView, bottom: UIView, dim: UIView)?
    private var guardTimer: Timer?

    private let parallax: CGFloat = 0.3
    private let dimMax: CGFloat = 0.2
    private let duration: TimeInterval = 0.5

    override public func load() {
        DispatchQueue.main.async { self.installEdge() }
    }

    private var web: WKWebView? { bridge?.webView }

    // MARK: - API

    @objc func begin(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.cleanup()
            guard let w = self.web, let win = w.window, let shot = w.snapshotView(afterScreenUpdates: false) else {
                call.resolve(); return
            }
            let ov = self.makeOverlay(w, win)
            shot.frame = ov.bounds
            ov.addSubview(shot)
            self.overlay = ov
            self.frozen = shot
            self.armGuard(1.5)
            call.resolve()
        }
    }

    @objc func go(_ call: CAPPluginCall) {
        let dir = call.getString("dir") ?? "push"
        let from = call.getInt("from") ?? -1
        let to = call.getInt("to") ?? -1
        DispatchQueue.main.async {
            guard let w = self.web, let ov = self.overlay, let old = self.frozen,
                  let new = w.snapshotView(afterScreenUpdates: false) else {
                self.cleanup(); call.resolve(); return
            }
            self.guardTimer?.invalidate()
            let W = ov.bounds.width, H = ov.bounds.height
            new.frame = ov.bounds
            let dim = UIView(frame: ov.bounds)
            dim.backgroundColor = .black
            dim.isUserInteractionEnabled = false

            var changes: () -> Void = {}
            var done: () -> Void = {}
            switch dir {
            case "pop":      // l'écran du dessus part à droite, celui d'avant revient de la gauche
                ov.insertSubview(dim, at: 0)
                ov.insertSubview(new, at: 0)
                self.shadow(old, vertical: false)
                new.transform = CGAffineTransform(translationX: -W * self.parallax, y: 0)
                dim.alpha = self.dimMax
                changes = { old.transform = CGAffineTransform(translationX: W, y: 0); new.transform = .identity; dim.alpha = 0 }
                done = { if to >= 0 { self.snaps = self.snaps.filter { $0.key < to } } }
            case "up":       // la rédaction monte comme une feuille
                ov.addSubview(dim)
                ov.addSubview(new)
                self.shadow(new, vertical: true)
                new.transform = CGAffineTransform(translationX: 0, y: H)
                dim.alpha = 0
                changes = { new.transform = .identity; dim.alpha = self.dimMax }
            case "down":     // la rédaction redescend
                ov.insertSubview(dim, at: 0)
                ov.insertSubview(new, at: 0)
                self.shadow(old, vertical: true)
                dim.alpha = self.dimMax
                changes = { old.transform = CGAffineTransform(translationX: 0, y: H); dim.alpha = 0 }
            default:         // push : le nouvel écran arrive de la droite par-dessus
                ov.addSubview(dim)
                ov.addSubview(new)
                self.shadow(new, vertical: false)
                new.transform = CGAffineTransform(translationX: W, y: 0)
                dim.alpha = 0
                changes = { new.transform = .identity; old.transform = CGAffineTransform(translationX: -W * self.parallax, y: 0); dim.alpha = self.dimMax }
                done = {
                    if from >= 0 {
                        old.removeFromSuperview()
                        old.transform = .identity
                        old.layer.shadowOpacity = 0
                        self.snaps[from] = old
                    }
                }
            }
            if to >= 0 { self.depth = to }
            UIView.animate(withDuration: self.duration, delay: 0, usingSpringWithDamping: 1, initialSpringVelocity: 0,
                           options: [.allowUserInteraction, .beginFromCurrentState], animations: changes) { _ in
                done()
                if self.overlay === ov { self.cleanup() } else { ov.removeFromSuperview() }
                call.resolve()
            }
        }
    }

    // l'interface a dessiné l'écran d'arrivée après un retour au doigt : on enlève la photo
    @objc func settle(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.drag == nil { self.cleanup() }
            call.resolve()
        }
    }

    @objc func state(_ call: CAPPluginCall) {
        let d = call.getInt("depth") ?? 0
        let e = call.getBool("edge") ?? false
        DispatchQueue.main.async {
            if d == 0 { self.snaps.removeAll() } else { self.snaps = self.snaps.filter { $0.key < d } }
            self.depth = d
            self.edgeOn = e
            call.resolve()
        }
    }

    // MARK: - Retour par le bord gauche (geste natif)

    private func installEdge() {
        guard let w = web, edge == nil else { return }
        let g = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(onEdge(_:)))
        g.edges = .left
        g.delegate = self
        w.addGestureRecognizer(g)
        w.scrollView.panGestureRecognizer.require(toFail: g)
        edge = g
    }

    public func gestureRecognizerShouldBegin(_ g: UIGestureRecognizer) -> Bool {
        return edgeOn && depth > 0 && snaps[depth - 1] != nil && overlay == nil
    }

    public func gestureRecognizer(_ g: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool {
        return false
    }

    // les zones qui défilent dans la page (liste, mail) attendent que le geste du bord ait échoué
    public func gestureRecognizer(_ g: UIGestureRecognizer, shouldBeRequiredToFailBy other: UIGestureRecognizer) -> Bool {
        return other is UIPanGestureRecognizer && other.view is UIScrollView
    }

    @objc private func onEdge(_ g: UIScreenEdgePanGestureRecognizer) {
        guard let w = web else { return }
        let W = w.bounds.width
        switch g.state {
        case .began:
            guard let win = w.window, let top = w.snapshotView(afterScreenUpdates: false), let bottom = snaps[depth - 1] else {
                g.isEnabled = false; g.isEnabled = true; return
            }
            let ov = makeOverlay(w, win)
            bottom.frame = ov.bounds
            bottom.transform = CGAffineTransform(translationX: -W * parallax, y: 0)
            ov.addSubview(bottom)
            let dim = UIView(frame: ov.bounds)
            dim.backgroundColor = .black
            dim.alpha = dimMax
            dim.isUserInteractionEnabled = false
            ov.addSubview(dim)
            top.frame = ov.bounds
            shadow(top, vertical: false)
            ov.addSubview(top)
            overlay = ov
            drag = (top, bottom, dim)
        case .changed:
            guard let d = drag else { return }
            let x = max(0, min(W, g.translation(in: w).x)), p = x / W
            d.top.transform = CGAffineTransform(translationX: x, y: 0)
            d.bottom.transform = CGAffineTransform(translationX: -W * parallax * (1 - p), y: 0)
            d.dim.alpha = dimMax * (1 - p)
        case .ended, .cancelled, .failed:
            guard let d = drag else { return }
            let x = max(0, min(W, g.translation(in: w).x)), v = g.velocity(in: w).x
            let back = g.state == .ended && (v > 300 || (x > W * 0.4 && v > -150))
            let remaining = back ? W - x : x
            let spring = remaining > 1 ? min(abs(v) / remaining, 12) : 0
            UIView.animate(withDuration: 0.45, delay: 0, usingSpringWithDamping: 1, initialSpringVelocity: spring,
                           options: [.allowUserInteraction, .beginFromCurrentState], animations: {
                if back {
                    d.top.transform = CGAffineTransform(translationX: W, y: 0)
                    d.bottom.transform = .identity
                    d.dim.alpha = 0
                } else {
                    d.top.transform = .identity
                    d.bottom.transform = CGAffineTransform(translationX: -W * self.parallax, y: 0)
                    d.dim.alpha = self.dimMax
                }
            }) { _ in
                self.drag = nil
                if back {
                    self.snaps.removeValue(forKey: self.depth - 1)
                    self.depth = max(0, self.depth - 1)
                    d.top.removeFromSuperview()
                    d.dim.removeFromSuperview()
                    self.armGuard(1.0)          // la photo reste jusqu'à ce que l'interface ait dessiné l'écran
                    self.notifyListeners("back", data: ["depth": self.depth])
                } else {
                    d.bottom.removeFromSuperview()
                    d.bottom.transform = .identity
                    self.cleanup()
                }
            }
        default:
            break
        }
    }

    // MARK: - Outils

    private func makeOverlay(_ w: WKWebView, _ win: UIWindow) -> UIView {
        let ov = UIView(frame: w.convert(w.bounds, to: win))
        ov.backgroundColor = w.backgroundColor ?? .black
        ov.clipsToBounds = true
        ov.isUserInteractionEnabled = true      // pas de toucher pendant la glissade
        win.addSubview(ov)
        return ov
    }

    private func shadow(_ v: UIView, vertical: Bool) {
        v.layer.shadowColor = UIColor.black.cgColor
        v.layer.shadowOpacity = 0.28
        v.layer.shadowRadius = 14
        v.layer.shadowOffset = vertical ? CGSize(width: 0, height: -2) : CGSize(width: -3, height: 0)
        v.layer.shadowPath = UIBezierPath(rect: v.bounds).cgPath
    }

    private func armGuard(_ t: TimeInterval) {
        guardTimer?.invalidate()
        guardTimer = Timer.scheduledTimer(withTimeInterval: t, repeats: false) { [weak self] _ in
            if self?.drag == nil { self?.cleanup() }
        }
    }

    private func cleanup() {
        guardTimer?.invalidate()
        guardTimer = nil
        overlay?.removeFromSuperview()
        overlay = nil
        frozen = nil
    }
}
