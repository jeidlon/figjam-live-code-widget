/** @jsx figma.widget.h */

import { once, showUI } from '@create-figma-plugin/utilities'

const { widget } = figma
const { AutoLayout, Text, useSyncedState, usePropertyMenu, SVG, Rectangle } = widget

// 기본 코드 템플릿들
const CODE_TEMPLATES = {
  default: `// 🎉 Welcome to FigJam Live Code!
// JavaScript 코드를 입력하고 실행해보세요.

const greeting = "Hello, FigJam!";
console.log(greeting);

// 결과가 아래 미리보기에 표시됩니다.
document.body.innerHTML = \`
  <div style="
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100vh;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    font-family: 'Segoe UI', sans-serif;
  ">
    <h1 style="color: white; font-size: 24px;">
      \${greeting}
    </h1>
  </div>
\`;`,
  framerMotion: `// 🎨 Framer Motion Demo
// (Framer Motion은 iframe에서 로드됩니다)

const { motion } = window.Motion || {};

if (motion) {
  const App = () => {
    return React.createElement(motion.div, {
      animate: { 
        scale: [1, 1.2, 1],
        rotate: [0, 180, 360]
      },
      transition: { 
        duration: 2, 
        repeat: Infinity 
      },
      style: {
        width: 100,
        height: 100,
        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        borderRadius: 20,
        margin: '50px auto'
      }
    });
  };
  
  ReactDOM.render(
    React.createElement(App),
    document.getElementById('root')
  );
} else {
  document.body.innerHTML = '<p>Loading Framer Motion...</p>';
}`,
  animation: `// ✨ CSS Animation Demo
document.body.innerHTML = \`
  <style>
    @keyframes float {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-20px); }
    }
    @keyframes pulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(102, 126, 234, 0.7); }
      50% { box-shadow: 0 0 0 20px rgba(102, 126, 234, 0); }
    }
    .container {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    }
    .box {
      width: 80px;
      height: 80px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 16px;
      animation: float 3s ease-in-out infinite, pulse 2s infinite;
    }
  </style>
  <div class="container">
    <div class="box"></div>
  </div>
\`;`
}

export default function () {
  widget.register(LiveCodeWidget)
}

function LiveCodeWidget() {
  const [code, setCode] = useSyncedState('code', CODE_TEMPLATES.default)
  const [widgetWidth, setWidgetWidth] = useSyncedState('widgetWidth', 400)
  const [widgetHeight, setWidgetHeight] = useSyncedState('widgetHeight', 300)
  const [selectedImages, setSelectedImages] = useSyncedState<string[]>('selectedImages', [])
  const [codeTemplate, setCodeTemplate] = useSyncedState('template', 'default')

  // 프로퍼티 메뉴 아이템들
  const items: Array<WidgetPropertyMenuItem> = [
    {
      itemType: 'action',
      propertyName: 'edit',
      tooltip: '✏️ 코드 편집'
    },
    {
      itemType: 'separator'
    },
    {
      itemType: 'dropdown',
      propertyName: 'template',
      tooltip: '📝 템플릿 선택',
      selectedOption: codeTemplate,
      options: [
        { option: 'default', label: '🎉 Basic JavaScript' },
        { option: 'framerMotion', label: '🎨 Framer Motion' },
        { option: 'animation', label: '✨ CSS Animation' }
      ]
    },
    {
      itemType: 'separator'
    },
    {
      itemType: 'action',
      propertyName: 'importImages',
      tooltip: '🖼️ FigJam 이미지 가져오기'
    },
    {
      itemType: 'separator'
    },
    {
      itemType: 'action',
      propertyName: 'sizeSmall',
      tooltip: '📐 Small (300x200)'
    },
    {
      itemType: 'action',
      propertyName: 'sizeMedium',
      tooltip: '📐 Medium (400x300)'
    },
    {
      itemType: 'action',
      propertyName: 'sizeLarge',
      tooltip: '📐 Large (600x450)'
    }
  ]

  async function onChange({ propertyName }: WidgetPropertyEvent): Promise<void> {
    if (propertyName === 'edit') {
      await new Promise<void>((resolve) => {
        showUI(
          { 
            height: 600, 
            width: 800,
            title: 'Live Code Editor'
          },
          { 
            code, 
            selectedImages,
            template: codeTemplate
          }
        )
        
        once('UPDATE_CODE', (newCode: string) => {
          setCode(newCode)
          resolve()
        })
        
        once('CLOSE_UI', () => {
          figma.closePlugin()
          resolve()
        })
      })
    } else if (propertyName === 'template') {
      // 템플릿 변경은 dropdown에서 자동 처리됨
    } else if (propertyName === 'importImages') {
      // FigJam 보드에서 선택된 이미지들 가져오기
      const selection = figma.currentPage.selection
      const imageUrls: string[] = []
      
      for (const node of selection) {
        if ('fills' in node && Array.isArray(node.fills)) {
          for (const fill of node.fills) {
            if (fill.type === 'IMAGE' && fill.imageHash) {
              const image = figma.getImageByHash(fill.imageHash)
              if (image) {
                const bytes = await image.getBytesAsync()
                const base64 = figma.base64Encode(bytes)
                imageUrls.push(`data:image/png;base64,${base64}`)
              }
            }
          }
        }
      }
      
      if (imageUrls.length > 0) {
        setSelectedImages(imageUrls)
        figma.notify(`✅ ${imageUrls.length}개 이미지를 가져왔습니다!`)
      } else {
        figma.notify('⚠️ 이미지가 포함된 요소를 선택해주세요.')
      }
    } else if (propertyName === 'sizeSmall') {
      setWidgetWidth(300)
      setWidgetHeight(200)
    } else if (propertyName === 'sizeMedium') {
      setWidgetWidth(400)
      setWidgetHeight(300)
    } else if (propertyName === 'sizeLarge') {
      setWidgetWidth(600)
      setWidgetHeight(450)
    }
  }

  // 템플릿 변경 처리
  async function onTemplateChange({ propertyName, propertyValue }: WidgetPropertyEvent): Promise<void> {
    if (propertyName === 'template' && propertyValue) {
      setCodeTemplate(propertyValue as string)
      const template = CODE_TEMPLATES[propertyValue as keyof typeof CODE_TEMPLATES]
      if (template) {
        setCode(template)
      }
    }
    await onChange({ propertyName, propertyValue })
  }

  usePropertyMenu(items, onTemplateChange)

  // 코드 아이콘 SVG
  const codeIcon = `
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 18L2 12L8 6" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M16 6L22 12L16 18" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `

  const codePreview = code.length > 100 ? code.substring(0, 100) + '...' : code

  return (
    <AutoLayout
      direction="vertical"
      cornerRadius={12}
      effect={{
        blur: 10,
        color: { a: 0.25, b: 0, g: 0, r: 0 },
        offset: { x: 0, y: 4 },
        spread: 0,
        type: 'drop-shadow'
      }}
      fill="#1e1e2e"
      width={widgetWidth}
      height={widgetHeight}
      padding={0}
      overflow="hidden"
    >
      {/* 헤더 */}
      <AutoLayout
        direction="horizontal"
        fill="#313244"
        width="fill-parent"
        height={40}
        padding={{ horizontal: 12, vertical: 8 }}
        verticalAlignItems="center"
        spacing={8}
      >
        {/* 트래픽 라이트 */}
        <AutoLayout direction="horizontal" spacing={6}>
          <Rectangle width={12} height={12} cornerRadius={6} fill="#f38ba8" />
          <Rectangle width={12} height={12} cornerRadius={6} fill="#fab387" />
          <Rectangle width={12} height={12} cornerRadius={6} fill="#a6e3a1" />
        </AutoLayout>
        
        <AutoLayout direction="horizontal" spacing={6} verticalAlignItems="center">
          <SVG src={codeIcon} width={18} height={18} />
          <Text
            fontSize={13}
            fontWeight={600}
            fill="#cdd6f4"
            fontFamily="Segoe UI"
          >
            Live Code Widget
          </Text>
        </AutoLayout>
        
        {selectedImages.length > 0 && (
          <Text fontSize={11} fill="#89b4fa">
            📷 {selectedImages.length}
          </Text>
        )}
      </AutoLayout>

      {/* 코드 영역 */}
      <AutoLayout
        direction="vertical"
        fill="#1e1e2e"
        width="fill-parent"
        height="fill-parent"
        padding={12}
      >
        <Text
          fontSize={11}
          fontFamily="Consolas"
          fill="#6c7086"
          width="fill-parent"
          truncate={4}
        >
          {codePreview}
        </Text>
        
        <AutoLayout height="fill-parent" />
        
        <AutoLayout
          direction="horizontal"
          width="fill-parent"
          horizontalAlignItems="end"
        >
          <Text fontSize={10} fill="#45475a">
            👆 우클릭 → 코드 편집
          </Text>
        </AutoLayout>
      </AutoLayout>
    </AutoLayout>
  )
}
