import AuthenticationServices
import Capacitor
import CryptoKit
import UIKit

/// Entrar com Apple e com Google (30/12/2026). Só pede a conta ao iPhone e devolve a prova (idToken) para a página,
/// que a entrega ao Firebase (nuvem.js, entrarCom). Sem bibliotecas de fora: a Apple pelo próprio iOS e o Google pela janela
/// de login do sistema (código + PKCE, o fluxo do Google para apps, sem segredo no app).
final class LoginPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "LoginPlugin"
    let jsName = "Login"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "apple", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "google", returnType: CAPPluginReturnPromise)
    ]

    private var pedido: CAPPluginCall?
    private var nonce = ""
    private var janela: ASWebAuthenticationSession?

    @MainActor private var tela: ASPresentationAnchor { bridge?.viewController?.view.window ?? ASPresentationAnchor() }

    private static func aleatorio() -> String {
        var bytes = [UInt8](repeating: 0, count: 32)
        precondition(SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess)
        return base64url(Data(bytes))
    }

    private static func base64url(_ d: Data) -> String {
        d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }

    // MARK: Apple

    @objc func apple(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [self] in
            guard pedido == nil else { return call.reject("já tem um pedido aberto", "ocupado") }
            pedido = call
            nonce = Self.aleatorio()
            let r = ASAuthorizationAppleIDProvider().createRequest()
            r.requestedScopes = [.fullName, .email]
            r.nonce = SHA256.hash(data: Data(nonce.utf8)).map { String(format: "%02x", $0) }.joined()
            let c = ASAuthorizationController(authorizationRequests: [r])
            c.delegate = self
            c.presentationContextProvider = self
            c.performRequests()
        }
    }

    // MARK: Google

    @objc func google(_ call: CAPPluginCall) {
        let sufixo = ".apps.googleusercontent.com"
        guard let id = call.getString("clientId"), id.hasSuffix(sufixo) else { return call.reject("sem o ID do Google", "sem-id") }
        let esquema = "com.googleusercontent.apps." + id.dropLast(sufixo.count)
        let volta = esquema + ":/oauth2callback", verificador = Self.aleatorio(), estado = Self.aleatorio()
        var u = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        u.queryItems = [
            .init(name: "client_id", value: id), .init(name: "redirect_uri", value: volta), .init(name: "response_type", value: "code"),
            .init(name: "scope", value: "openid email profile"), .init(name: "state", value: estado), .init(name: "prompt", value: "select_account"),
            .init(name: "hl", value: "pt-BR"), .init(name: "code_challenge_method", value: "S256"),
            .init(name: "code_challenge", value: Self.base64url(Data(SHA256.hash(data: Data(verificador.utf8)))))
        ]
        let endereco = u.url!
        DispatchQueue.main.async { [self] in
            guard janela == nil else { return call.reject("já tem um pedido aberto", "ocupado") }
            let s = ASWebAuthenticationSession(url: endereco, callbackURLScheme: esquema) { [weak self] url, erro in
                DispatchQueue.main.async {
                    self?.janela = nil
                    if let e = erro as? ASWebAuthenticationSessionError, e.code == .canceledLogin { return call.reject("cancelado", "cancelado") }
                    let itens = url.flatMap { URLComponents(url: $0, resolvingAgainstBaseURL: false)?.queryItems } ?? []
                    func valor(_ n: String) -> String? { itens.first { $0.name == n }?.value }
                    if valor("error") == "access_denied" { return call.reject("cancelado", "cancelado") }
                    guard valor("state") == estado, let codigo = valor("code") else {
                        return call.reject(erro?.localizedDescription ?? valor("error") ?? "resposta sem código", "falhou")
                    }
                    Self.troca(["client_id": id, "code": codigo, "code_verifier": verificador, "grant_type": "authorization_code", "redirect_uri": volta], call)
                }
            }
            s.presentationContextProvider = self
            janela = s
            if !s.start() { janela = nil; call.reject("não abriu a janela do Google", "falhou") }
        }
    }

    /// troca o código pela prova, direto com o Google
    private static func troca(_ campos: [String: String], _ call: CAPPluginCall) {
        var r = URLRequest(url: URL(string: "https://oauth2.googleapis.com/token")!)
        r.httpMethod = "POST"
        r.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        let livres = CharacterSet.alphanumerics.union(CharacterSet(charactersIn: "-._~"))
        r.httpBody = Data(campos.map { "\($0)=\($1.addingPercentEncoding(withAllowedCharacters: livres) ?? "")" }.joined(separator: "&").utf8)
        URLSession.shared.dataTask(with: r) { dados, _, erro in
            let j = dados.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } ?? [:]
            guard let prova = j["id_token"] as? String else {
                return call.reject(erro?.localizedDescription ?? j["error"] as? String ?? "o Google não respondeu", "falhou")
            }
            call.resolve(["idToken": prova, "accessToken": j["access_token"] as? String ?? ""])
        }.resume()
    }
}

extension LoginPlugin: ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding, ASWebAuthenticationPresentationContextProviding {
    @MainActor func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { tela }
    @MainActor func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor { tela }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let call = pedido else { return }
        pedido = nil
        guard let c = authorization.credential as? ASAuthorizationAppleIDCredential,
              let prova = c.identityToken.flatMap({ String(data: $0, encoding: .utf8) }) else { return call.reject("a Apple não mandou a prova", "falhou") }
        call.resolve([
            "idToken": prova,
            "nonce": nonce,
            "code": c.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? "",   // só serve para cancelar o acesso ao excluir a conta
            "nome": c.fullName?.givenName ?? ""   // a Apple só manda o nome na primeira vez
        ])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        guard let call = pedido else { return }
        pedido = nil
        call.reject(error.localizedDescription, (error as? ASAuthorizationError)?.code == .canceled ? "cancelado" : "falhou")
    }
}
