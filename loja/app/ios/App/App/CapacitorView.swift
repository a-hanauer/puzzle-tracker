import SwiftUI
import Capacitor
import WebKit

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

    private let abas = AbasPlugin()

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(IconePlugin())
        bridge?.registerPluginInstance(abas)
        bridge?.registerPluginInstance(LoginPlugin())
        // sem o elástico da rolagem mostrando branco: o fundo acompanha o tema do iPhone até a página pintar
        view.backgroundColor = UIColor(named: "Fundo")
        webView?.isOpaque = false
        webView?.backgroundColor = UIColor(named: "Fundo")
        webView?.scrollView.backgroundColor = UIColor(named: "Fundo")
        // o iOS 26 cobre a página atrás do relógio com uma faixa opaca e um fio embaixo; sem ela, a página vai até o alto da tela, como na web
        if #available(iOS 26.0, *) { webView?.scrollView.topEdgeEffect.isHidden = true }
        if let webView { abas.monta(em: view, webView: webView) }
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

/// Barra de abas do iOS, por cima do painel, só no modo normal: no minimalista a página pede para escondê-la (loja/abas-nativas.js manda o estado). Fora do painel ela some:
/// ao abrir um jogo o endereço muda, e a barra só volta quando o painel manda o estado de novo.
final class AbasPlugin: CAPPlugin, CAPBridgedPlugin, UITabBarDelegate {
    let identifier = "AbasPlugin"
    let jsName = "Abas"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "estado", returnType: CAPPluginReturnPromise)]

    private static let abas = [("jogos", "Jogos"), ("ranking", "Ranking"), ("estatisticas", "Estatísticas"), ("configuracoes", "Ajustes")]
    private let barra = UITabBar()
    private weak var pagina: WKWebView?
    private var endereco: NSKeyValueObservation?
    private var corDaPagina: NSKeyValueObservation?
    private var visivel = false

    func monta(em view: UIView, webView: WKWebView) {
        pagina = webView
        barra.delegate = self
        barra.items = Self.abas.enumerated().map { UITabBarItem(title: $1.1, image: UIImage(named: "aba-\($1.0)"), tag: $0) }
        barra.items?[1].badgeColor = UIColor(red: 0xE2 / 255, green: 0x43 / 255, blue: 0x3F / 255, alpha: 1)
        barra.tintColor = .label
        barra.isHidden = true
        barra.alpha = 0
        barra.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(barra)
        NSLayoutConstraint.activate([
            barra.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            barra.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            barra.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])
        corDaPagina = webView.observe(\.themeColor, options: [.new]) { [weak self] _, _ in DispatchQueue.main.async { self?.pintaFundo() } }
        endereco = webView.observe(\.url, options: [.new]) { [weak self] web, _ in
            DispatchQueue.main.async { if !Self.ehPainel(web.url) { self?.mostra(false, anima: false) } }
        }
    }

    /// O que aparece atrás da página (faixa do relógio, elástico da rolagem) tem a cor de fundo da página
    /// de agora: a meta theme-color, que loja/cor-fundo.js mantém em dia (tema, Modo minimalista, sol e lua do Eclipse).
    private func pintaFundo() {
        guard let pagina else { return }
        let cor = pagina.themeColor ?? UIColor(named: "Fundo")
        pagina.backgroundColor = cor
        pagina.scrollView.backgroundColor = cor
        pagina.underPageBackgroundColor = cor
    }

    private static func ehPainel(_ url: URL?) -> Bool { ["", "/", "/index.html"].contains(url?.path ?? "") }

    @objc func estado(_ call: CAPPluginCall) {
        let aba = call.getString("aba", "jogos"), tema = call.getString("tema", "")
        let novo = call.getBool("novo", false), ver = call.getBool("visivel", true), seco = call.getBool("seco", false)
        DispatchQueue.main.async { [self] in
            guard let view = barra.superview else { return call.reject("sem barra") }
            // o tema escolhido em Ajustes vale para a janela toda: barra, relógio e fundo atrás da página (também dentro dos jogos)
            view.window?.overrideUserInterfaceStyle = tema == "dark" ? .dark : tema == "light" ? .light : .unspecified
            barra.items?[1].badgeValue = novo ? "" : nil
            let i = Self.abas.firstIndex { $0.0 == aba } ?? 0
            if barra.selectedItem?.tag != i { barra.selectedItem = barra.items?[i] }
            mostra(ver && Self.ehPainel(pagina?.url), anima: !seco)
            view.layoutIfNeeded()
            call.resolve(["altura": Double(view.bounds.maxY - barra.frame.minY)])
        }
    }

    private func mostra(_ v: Bool, anima: Bool) {
        guard v != visivel else { return }
        visivel = v
        if v { barra.isHidden = false }
        UIView.animate(withDuration: anima && !UIAccessibility.isReduceMotionEnabled ? 0.2 : 0, animations: { self.barra.alpha = v ? 1 : 0 },
                       completion: { _ in self.barra.isHidden = !self.visivel })
    }

    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        pagina?.evaluateJavaScript("window.abaNativa && abaNativa('\(Self.abas[item.tag].0)')")
    }
}
