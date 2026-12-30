#!/bin/sh
# Xcode Cloud: roda logo depois de clonar o repositório. Instala o Node e as dependências e monta a versão da loja
# (dist-loja/ e node_modules/ ficam fora do git). O número de build quem põe é o próprio Xcode Cloud.
set -e
export HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1
brew install node
node --version

cd "$(dirname "$0")/../../.."   # loja/app
npm ci --no-audit --no-fund
npm run sync

# o Team da conta não fica no repositório, que é público: vem do próprio Xcode Cloud
if [ -n "$CI_TEAM_ID" ]; then
  P=ios/App/App.xcodeproj/project.pbxproj
  sed -i.antes "s/CODE_SIGN_STYLE = Automatic;/CODE_SIGN_STYLE = Automatic; DEVELOPMENT_TEAM = $CI_TEAM_ID;/" "$P"
  rm "$P.antes"
  grep -q "DEVELOPMENT_TEAM = $CI_TEAM_ID;" "$P"
fi
