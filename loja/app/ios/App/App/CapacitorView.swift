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
        // sem o elástico da rolagem mostrando branco: o fundo acompanha o tema do iPhone até a página pintar
        view.backgroundColor = UIColor(named: "Fundo")
        webView?.isOpaque = false
        webView?.backgroundColor = UIColor(named: "Fundo")
        webView?.scrollView.backgroundColor = UIColor(named: "Fundo")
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

/// Barra de abas do iOS, por cima do painel (loja/abas-nativas.js manda o estado). Fora do painel ela some:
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
    private var minimal: Bool?
    private var visivel = false

    func monta(em view: UIView, webView: WKWebView) {
        pagina = webView
        barra.delegate = self
        barra.items = Self.abas.enumerated().map { UITabBarItem(title: $1.1, image: nil, tag: $0) }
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

    /// O que aparece atrás da página (faixa do relógio, elástico da rolagem) acompanha a página de agora:
    /// no minimalista, o fundo do modo; no normal, a cor de cada jogo (meta theme-color).
    private func pintaFundo() {
        guard let pagina else { return }
        let cor = minimal == true ? Self.cor(0xF2F2F0, 0x000000) : pagina.themeColor ?? UIColor(named: "Fundo")
        pagina.backgroundColor = cor
        pagina.scrollView.backgroundColor = cor
        pagina.underPageBackgroundColor = cor
    }

    private static func cor(_ claro: UInt32, _ escuro: UInt32) -> UIColor {
        UIColor { t in
            let c = t.userInterfaceStyle == .dark ? escuro : claro
            return UIColor(red: CGFloat(c >> 16 & 255) / 255, green: CGFloat(c >> 8 & 255) / 255, blue: CGFloat(c & 255) / 255, alpha: 1)
        }
    }

    private static func ehPainel(_ url: URL?) -> Bool { ["", "/", "/index.html"].contains(url?.path ?? "") }

    @objc func estado(_ call: CAPPluginCall) {
        let aba = call.getString("aba", "jogos"), tema = call.getString("tema", "")
        let min = call.getBool("minimal", false), novo = call.getBool("novo", false), ver = call.getBool("visivel", true)
        DispatchQueue.main.async { [self] in
            guard let view = barra.superview else { return call.reject("sem barra") }
            // o tema escolhido em Ajustes vale para a janela toda: barra, relógio e fundo atrás da página (também dentro dos jogos)
            view.window?.overrideUserInterfaceStyle = tema == "dark" ? .dark : tema == "light" ? .light : .unspecified
            veste(min)
            pintaFundo()
            barra.items?[1].badgeValue = novo ? "" : nil
            let i = Self.abas.firstIndex { $0.0 == aba } ?? 0
            if barra.selectedItem?.tag != i { barra.selectedItem = barra.items?[i] }
            mostra(ver && Self.ehPainel(pagina?.url), anima: true)
            view.layoutIfNeeded()
            call.resolve(["altura": Double(view.bounds.maxY - barra.frame.minY)])
        }
    }

    /// Ícones e cores do modo: normal = traço, aba atual na cor do texto; minimalista = pontos, aba atual em vermelho ("agora").
    private func veste(_ min: Bool) {
        guard minimal != min else { return }
        minimal = min
        for (i, aba) in Self.abas.enumerated() { barra.items?[i].image = UIImage(named: "aba-\(aba.0)" + (min ? "-min" : "")) }
        barra.tintColor = min ? Self.cor(0xD71921, 0xFF2B2B) : .label
        barra.unselectedItemTintColor = min ? Self.cor(0x66665F, 0x9C9C96) : .secondaryLabel
        let fonte: [NSAttributedString.Key: Any]? = min ? [.font: UIFont.monospacedSystemFont(ofSize: 10, weight: .medium)] : nil
        barra.items?.forEach { item in
            item.setTitleTextAttributes(fonte, for: .normal)
            item.setTitleTextAttributes(fonte, for: .selected)
            item.badgeColor = Self.cor(0xE2433F, 0xE2433F)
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
