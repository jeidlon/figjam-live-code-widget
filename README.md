# 🎮 FigJam Live Code Playground

FigJam 보드에서 JavaScript/CSS/Framer Motion 코드를 실시간으로 작성하고 실행할 수 있는 위젯입니다.

## ✨ 기능

- **💻 라이브 코드 에디터**: JavaScript 코드를 작성하고 즉시 실행
- **🎨 Framer Motion 지원**: React + Framer Motion 애니메이션 데모 가능
- **🖼️ FigJam 이미지 연동**: 보드의 이미지를 선택해서 코드에서 사용
- **📝 템플릿**: 기본 JS, Framer Motion, CSS Animation 템플릿 제공
- **📐 크기 조절**: Small/Medium/Large 사이즈 선택

## 🚀 설치 및 사용

### 개발 모드로 실행

1. Figma Desktop 앱 실행
2. FigJam 파일 열기
3. `Plugins` → `Development` → `Import plugin from manifest...`
4. 이 폴더의 `manifest.json` 선택
5. 위젯 패널에서 "🎮 Live Code Playground" 추가

### 빌드

```bash
npm install
npm run build
```

### 개발 (watch mode)

```bash
npm run watch
```

## 📖 사용법

1. **코드 편집**: 위젯 우클릭 → "✏️ 코드 편집"
2. **템플릿 변경**: 우클릭 메뉴에서 템플릿 선택
3. **이미지 연동**: 
   - FigJam에서 이미지를 선택
   - 우클릭 → "🖼️ FigJam 이미지 가져오기"
   - 에디터에서 가져온 이미지 클릭하여 코드에 삽입

## ⌨️ 단축키

- `Ctrl + Enter`: 코드 실행
- `Ctrl + S`: 저장

## 🛠️ 기술 스택

- TypeScript
- Preact
- Figma Widget API
- React (iframe 내)
- Framer Motion (iframe 내)
