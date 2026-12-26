# Rastreador Solar — React Native (Expo)

App mobile de **horários solares** feito com **React Native + Expo (SDK 58) + TypeScript**. Consulte **nascer e pôr do sol**, **hora dourada**, **crepúsculos** (civil, náutico e astronômico), **meio-dia solar**, **duração do dia** e **altitude** para cidades brasileiras e do mundo, usando a [Sunrise-Sunset API](https://sunrise-sunset.org/api), a [Open-Meteo Elevation API](https://open-meteo.com/en/docs/elevation-api) e a busca de cidades da Open-Meteo Geocoding (todas públicas e sem chave). Salve seus **locais favoritos** no aparelho com AsyncStorage. Funciona em **iOS, Android e Web** (react-native-web), sem backend nem segredos.

[![CI](https://github.com/Godoy94/react-native-sun-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/Godoy94/react-native-sun-tracker/actions/workflows/ci.yml)

<p align="center">
  <img src="docs/screenshot.png" alt="Horários solares de São Paulo" width="300" />
</p>

## Funcionalidades

- **Busca de cidades** em português (Open-Meteo Geocoding) com resultados mostrando estado/região e país, além de **sugestões rápidas** (São Paulo, Rio de Janeiro, Recife, Manaus, Lisboa, Tóquio).
- **Nascer e pôr do sol** em destaque, com **barra de progresso do dia** e a fase atual (noite, amanhecendo, dia, anoitecendo) quando a data é hoje.
- **Navegação por data**: dia anterior, próximo dia e "Voltar para hoje", sempre no **fuso horário do local**.
- **Duração do dia** e comparação com o dia anterior (quantos minutos de luz a mais ou a menos).
- **Hora dourada aproximada** da manhã e da tarde.
- **Crepúsculos** civil, náutico e astronômico, de manhã e à noite.
- **Altitude** do local (Open-Meteo Elevation) e coordenadas.
- **Locais salvos** no AsyncStorage (Zustand `persist`): salvar/remover o local atual, abrir um local salvo com um toque, remover individualmente e limpar com confirmação; o último local consultado é lembrado.
- **Estados de carregamento, erro com "Tentar novamente" e vazio**, incluindo mensagens para respostas de erro da Sunrise-Sunset API.
- **Visual escuro em tons de azul e âmbar**, pensado primeiro para celular, com rótulos de acessibilidade.

## Stack

- Expo SDK 58, React Native 0.89, React 19, TypeScript (strict)
- Expo Router (navegação baseada em arquivos)
- Zustand + `@react-native-async-storage/async-storage`
- react-native-web (execução no navegador)
- Jest (`jest-expo`) + `@testing-library/react-native`
- ESLint (`eslint-config-expo`)
- GitHub Actions (lint, type check, testes e export web) em Node 22

## Estrutura de pastas

```
src/
├── app/          # Rotas (Expo Router): horários solares e locais salvos
├── components/   # Abas, busca, botões, chips, barra de progresso e estados
├── services/     # Cliente HTTP, Sunrise-Sunset, Open-Meteo Elevation e Geocoding
├── store/        # Locais salvos e último local, persistidos no AsyncStorage
├── hooks/        # useAsync, useHydrated
├── utils/        # Datas, fusos, formatação de horários, hora dourada e fase do dia
├── theme/        # Paleta escura
├── types/        # Tipos do domínio
└── __tests__/    # Testes das telas
```

## Como rodar

Requer Node.js 22 ou superior.

```bash
npm install
npx expo start
```

Depois:

- **Expo Go (celular)**: instale o app **Expo Go**, escaneie o QR code exibido no terminal (celular e computador na mesma rede).
- **Emulador**: pressione `a` (Android) ou `i` (iOS, somente macOS).
- **Navegador**: pressione `w` ou rode `npm run web`.

### Scripts

```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm test            # Jest (jest-expo + Testing Library)
npm run build:web   # expo export --platform web (gera dist/)
```

## APIs

- `https://api.sunrise-sunset.org/json?lat=-23.55&lng=-46.63&date=2026-12-26&formatted=0&tzid=America/Sao_Paulo` — horários solares.
- `https://api.open-meteo.com/v1/elevation?latitude=-23.55&longitude=-46.63` — altitude.
- `https://geocoding-api.open-meteo.com/v1/search?name=Recife&count=8&language=pt` — busca de cidades.

## Licença

Projeto de portfólio, uso livre para estudo.
