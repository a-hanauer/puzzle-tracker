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
        bridge?.registerPluginInstance(IconePlugin())
        // sem o elástico da rolagem mostrando branco: o fundo acompanha o tema do iPhone até a página pintar
        view.backgroundColor = UIColor(named: "Fundo")
        webView?.isOpaque = false
        webView?.backgroundColor = UIColor(named: "Fundo")
        webView?.scrollView.backgroundColor = UIColor(named: "Fundo")
    }
}

/// O ícone acompanha o Modo minimalista. O painel diz qual quer a cada abertura; só troca se for outro
/// (o iPhone mostra um aviso próprio a cada troca, que não dá para esconder).
final class IconePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "IconePlugin"
    let jsName = "Icone"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "usar", returnType: CAPPluginReturnPromise)]

    @objc func usar(_ call: CAPPluginCall) {
        let nome: String? = call.getBool("minimal", false) ? "AppIconMinimal" : nil
        DispatchQueue.main.async {
            let app = UIApplication.shared
            guard app.supportsAlternateIcons, app.alternateIconName != nome else { return call.resolve() }
            app.setAlternateIconName(nome) { erro in
                if let erro { call.reject(erro.localizedDescription) } else { call.resolve() }
            }
        }
    }
}
