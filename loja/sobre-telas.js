// Ajustes → Sobre (30/12/2026), só na versão da App Store: contato público e política de privacidade dentro do app (a Apple pede os dois:
// diretrizes 1.2 e 5.1.1). monta.mjs põe o e-mail (loja/nome.json) e a data. O mesmo texto fica no documento público da política: mudou aqui, mudar lá.
const CONTATO = "";
const POLITICA = `<p>O Jogos do Dia guarda seu progresso no seu aparelho. Dados só saem dele se você entrar no ranking com amigos ou numa conta. O app não tem anúncios e não rastreia você em outros apps ou sites.</p>
<h3>Quem é o responsável</h3>
<p>O desenvolvedor do app, identificado na App Store. Contato: <a href="mailto:${CONTATO}">${CONTATO}</a>.</p>
<h3>Dados que tratamos</h3>
<ul><li><b>Progresso, resultados e ajustes:</b> sempre no aparelho, para continuar as partidas e mostrar as estatísticas. Com uma conta, uma cópia fica na nuvem.</li>
<li><b>Identificador de conta:</b> criado sem cadastro quando você entra no ranking, para reconhecer você no grupo.</li>
<li><b>Apelido e resultados por jogo e dia, com o uso de dica:</b> ao participar de um grupo, para montar o ranking.</li>
<li><b>Conta com e-mail:</b> e-mail e senha, para entrar em outro aparelho e recuperar a senha.</li>
<li><b>Conta com Apple ou Google:</b> identificador, e-mail e nome que eles informam (com a Apple, você pode esconder o e-mail; o Google também envia o link da foto do perfil). O primeiro nome vira sugestão de apelido.</li>
<li><b>Denúncias:</b> quem denunciou, quem foi denunciado, o nome, o grupo, o motivo e a data, para analisar o caso.</li>
<li><b>Endereço IP e dados técnicos:</b> ao usar a conta, para segurança e prevenção de abuso, pelo Google.</li></ul>
<p>Não pedimos telefone, localização, contatos nem acesso às suas fotos.</p>
<h3>Quem vê seus dados</h3>
<ul><li><b>Pessoas do seu grupo</b> veem seu apelido e seus resultados. Quem tem o código pode entrar no grupo: compartilhe só com quem você conhece.</li>
<li><b>Google</b> guarda e processa os dados em nosso nome, pelo Firebase. O serviço de contas funciona nos Estados Unidos, então esses dados saem do Brasil.</li></ul>
<p>Não vendemos seus dados.</p>
<h3>Por quanto tempo guardamos</h3>
<p>Os dados da nuvem ficam enquanto a conta existir. Depois da exclusão, o Google remove os dados da conta dos seus sistemas e cópias de segurança em até 180 dias. As denúncias continuam guardadas depois da exclusão, para proteger as outras pessoas; peça a remoção pelo e-mail de contato.</p>
<h3>Como excluir seus dados</h3>
<p>Em Ajustes → Conta na nuvem → Excluir conta. Isso apaga a conta, o apelido, os resultados nos grupos e a cópia do progresso na nuvem. O progresso salvo no aparelho fica nele até você apagar o app. Sair de um grupo também apaga seus resultados daquele grupo.</p>
<h3>Idade mínima</h3>
<p>O app é para maiores de 18 anos. Se soubermos que uma conta é de alguém mais novo, excluiremos a conta e os dados dela.</p>
<h3>Seus direitos</h3>
<p>A Lei Geral de Proteção de Dados (LGPD) garante a você confirmar o tratamento, acessar, corrigir, levar e excluir seus dados, além de retirar o consentimento. Peça pelo e-mail de contato. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
<h3>Mudanças nesta política</h3>
<p>Se algo importante mudar, avisaremos no app antes de a mudança valer.</p>`;
document.head.insertAdjacentHTML("beforeend", `<style>
  a.set-btn { text-decoration: none; box-sizing: border-box; }
  #gSheet .pol { padding: 0 4px 12px; font-size: .9rem; line-height: 1.5; overflow-wrap: anywhere; } #gSheet .pol .dt { color: var(--muted); font-size: .8rem; }
  #gSheet .pol h3 { font-size: .95rem; margin: 20px 0 6px; } #gSheet .pol p { margin: 0 0 8px; } #gSheet .pol ul { margin: 0 0 8px; padding-left: 18px; } #gSheet .pol li { margin-bottom: 6px; }
  #gSheet .pol a { color: inherit; }
</style>`);
document.querySelector("#viewSettings .set-page").insertAdjacentHTML("beforeend", `<div class="set-label" style="margin-top:22px">Sobre</div>
  <div class="set-grupo"><a class="set-btn" href="mailto:${CONTATO}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7.5 8 6 8-6"/></svg><span class="tx">Falar com a gente<small>${CONTATO}</small></span></a>
  <button class="set-btn" id="politica" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/></svg><span class="tx">Política de privacidade</span></button></div>`);
document.getElementById("politica").onclick = () => { gSheet("Política de privacidade", `<div class="pol"><p class="dt">Versão de 30/12/2026</p>${POLITICA}</div>`).querySelector(".sheet").scrollTop = 0; };
