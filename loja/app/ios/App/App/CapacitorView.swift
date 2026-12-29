import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        JogosViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Cada jogo é uma pasta com o seu index.html ("/sanduba/"). O roteador padrão do Capacitor
/// abriria sempre o painel; este abre o index.html da pasta pedida.
struct JogosRouter: Router {
    var basePath: String = ""

    func route(for path: String) -> String {
        guard URL(fileURLWithPath: path).pathExtension.isEmpty else { return basePath + path }
        return basePath + (path.hasSuffix("/") ? path : path + "/") + "index.html"
    }
}

final class JogosViewController: CAPBridgeViewController {
    override func router() -> Router { JogosRouter() }

    override func capacitorDidLoad() {
        // sem o elástico da rolagem mostrando branco: o fundo acompanha o tema do iPhone até a página pintar
        view.backgroundColor = UIColor(named: "Fundo")
        webView?.isOpaque = false
        webView?.backgroundColor = UIColor(named: "Fundo")
        webView?.scrollView.backgroundColor = UIColor(named: "Fundo")
    }
}
