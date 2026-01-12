import { emit, on } from '@create-figma-plugin/utilities'
import { h, render } from 'preact'
import { useCallback, useState, useEffect, useRef } from 'preact/hooks'

// 스타일 정의
const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as const,
    height: '100vh',
    backgroundColor: '#1e1e2e',
    fontFamily: "'Segoe UI', -apple-system, sans-serif",
    color: '#cdd6f4',
    overflow: 'hidden'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    backgroundColor: '#313244',
    borderBottom: '1px solid #45475a'
  },
  title: {
    fontSize: '14px',
    fontWeight: 600,
    color: '#cdd6f4',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  headerButtons: {
    display: 'flex',
    gap: '8px'
  },
  button: {
    padding: '8px 16px',
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 500,
    transition: 'all 0.2s ease'
  },
  runButton: {
    backgroundColor: '#a6e3a1',
    color: '#1e1e2e'
  },
  saveButton: {
    backgroundColor: '#89b4fa',
    color: '#1e1e2e'
  },
  cancelButton: {
    backgroundColor: '#45475a',
    color: '#cdd6f4'
  },
  mainArea: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden'
  },
  editorPane: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    borderRight: '1px solid #45475a'
  },
  previewPane: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    backgroundColor: '#181825'
  },
  paneHeader: {
    padding: '8px 12px',
    backgroundColor: '#313244',
    fontSize: '12px',
    fontWeight: 600,
    color: '#bac2de',
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  editor: {
    flex: 1,
    width: '100%',
    padding: '12px',
    backgroundColor: '#1e1e2e',
    color: '#cdd6f4',
    border: 'none',
    outline: 'none',
    resize: 'none' as const,
    fontFamily: "'Consolas', 'Monaco', monospace",
    fontSize: '13px',
    lineHeight: '1.6'
  },
  preview: {
    flex: 1,
    border: 'none',
    backgroundColor: 'white'
  },
  imageGallery: {
    display: 'flex',
    gap: '8px',
    padding: '8px 12px',
    backgroundColor: '#11111b',
    overflowX: 'auto' as const,
    borderTop: '1px solid #45475a'
  },
  imageThumb: {
    width: '48px',
    height: '48px',
    borderRadius: '6px',
    objectFit: 'cover' as const,
    cursor: 'pointer',
    border: '2px solid transparent',
    transition: 'border-color 0.2s ease'
  },
  console: {
    padding: '8px 12px',
    backgroundColor: '#11111b',
    borderTop: '1px solid #45475a',
    fontSize: '11px',
    color: '#6c7086',
    maxHeight: '60px',
    overflowY: 'auto' as const
  }
}

// HTML 템플릿 생성 (Framer Motion 포함)
function generateHTML(code: string, images: string[]): string {
  // 이미지 배열을 JavaScript에서 사용할 수 있도록 변환
  const imagesJSON = JSON.stringify(images)

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <script src="https://unpkg.com/framer-motion@10.16.4/dist/framer-motion.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: 'Segoe UI', -apple-system, sans-serif;
      overflow: hidden;
    }
    #root { width: 100%; height: 100vh; }
    .error { 
      color: #f38ba8; 
      padding: 20px; 
      font-family: monospace;
      white-space: pre-wrap;
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <script>
    // FigJam에서 가져온 이미지들
    window.figjamImages = ${imagesJSON};
    
    // Framer Motion을 전역으로 노출
    window.Motion = window["framer-motion"] || {};
    
    // 콘솔 로그 캡처
    const originalLog = console.log;
    const originalError = console.error;
    const logs = [];
    
    console.log = (...args) => {
      logs.push({ type: 'log', message: args.join(' ') });
      originalLog.apply(console, args);
      window.parent.postMessage({ type: 'console', logs }, '*');
    };
    
    console.error = (...args) => {
      logs.push({ type: 'error', message: args.join(' ') });
      originalError.apply(console, args);
      window.parent.postMessage({ type: 'console', logs }, '*');
    };
    
    try {
      ${code}
    } catch (error) {
      document.getElementById('root').innerHTML = 
        '<div class="error">❌ Error: ' + error.message + '</div>';
      console.error(error.message);
    }
  </script>
</body>
</html>
`
}

interface PluginProps {
  code: string
  selectedImages: string[]
  template: string
}

function Plugin(props: PluginProps) {
  const [code, setCode] = useState(props.code)
  const [consoleLogs, setConsoleLogs] = useState<Array<{ type: string, message: string }>>([])
  const [previewKey, setPreviewKey] = useState(0)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const images = props.selectedImages || []

  // 콘솔 메시지 수신
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'console') {
        setConsoleLogs(event.data.logs)
      }
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [])

  // 코드 실행
  const handleRun = useCallback(() => {
    setConsoleLogs([])
    setPreviewKey(prev => prev + 1)
  }, [])

  // 저장 & 닫기
  const handleSave = useCallback(() => {
    emit('UPDATE_CODE', code)
  }, [code])

  // 취소
  const handleCancel = useCallback(() => {
    emit('CLOSE_UI')
  }, [])

  // 이미지 클릭 시 코드에 삽입
  const handleImageClick = useCallback((imageUrl: string, index: number) => {
    const imageCode = `\n// 🖼️ FigJam Image ${index + 1}\nconst image${index + 1} = window.figjamImages[${index}];\n`
    setCode(prev => prev + imageCode)
  }, [])

  // 키보드 단축키
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'Enter') {
          e.preventDefault()
          handleRun()
        } else if (e.key === 's') {
          e.preventDefault()
          handleSave()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleRun, handleSave])

  const previewHTML = generateHTML(code, images)
  const previewSrc = `data:text/html;charset=utf-8,${encodeURIComponent(previewHTML)}`

  return (
    <div style={styles.container}>
      {/* 헤더 */}
      <div style={styles.header}>
        <div style={styles.title}>
          <span>💻</span>
          <span>Live Code Editor</span>
        </div>
        <div style={styles.headerButtons}>
          <button
            style={{ ...styles.button, ...styles.runButton }}
            onClick={handleRun}
            title="Ctrl+Enter"
          >
            ▶ Run
          </button>
          <button
            style={{ ...styles.button, ...styles.saveButton }}
            onClick={handleSave}
            title="Ctrl+S"
          >
            💾 Save
          </button>
          <button
            style={{ ...styles.button, ...styles.cancelButton }}
            onClick={handleCancel}
          >
            ✕
          </button>
        </div>
      </div>

      {/* 메인 영역 */}
      <div style={styles.mainArea}>
        {/* 에디터 패널 */}
        <div style={styles.editorPane}>
          <div style={styles.paneHeader}>
            <span>📝</span>
            <span>Code</span>
            <span style={{ marginLeft: 'auto', opacity: 0.6, fontSize: '10px' }}>
              Ctrl+Enter: Run | Ctrl+S: Save
            </span>
          </div>
          <textarea
            style={styles.editor}
            value={code}
            onInput={(e) => setCode((e.target as HTMLTextAreaElement).value)}
            placeholder="// JavaScript 코드를 입력하세요..."
            spellcheck={false}
          />

          {/* 이미지 갤러리 */}
          {images.length > 0 && (
            <div style={styles.imageGallery}>
              <span style={{ fontSize: '11px', color: '#6c7086', alignSelf: 'center' }}>
                📷 클릭하여 코드에 추가:
              </span>
              {images.map((img, idx) => (
                <img
                  key={idx}
                  src={img}
                  style={styles.imageThumb}
                  onClick={() => handleImageClick(img, idx)}
                  title={`Image ${idx + 1} - 클릭하여 삽입`}
                />
              ))}
            </div>
          )}
        </div>

        {/* 미리보기 패널 */}
        <div style={styles.previewPane}>
          <div style={styles.paneHeader}>
            <span>👁️</span>
            <span>Preview</span>
            <span style={{ marginLeft: 'auto', opacity: 0.6, fontSize: '10px' }}>
              React & Framer Motion 지원
            </span>
          </div>
          <iframe
            ref={iframeRef}
            key={previewKey}
            style={styles.preview}
            src={previewSrc}
            sandbox="allow-scripts allow-same-origin"
          />

          {/* 콘솔 */}
          {consoleLogs.length > 0 && (
            <div style={styles.console}>
              {consoleLogs.map((log, idx) => (
                <div
                  key={idx}
                  style={{
                    color: log.type === 'error' ? '#f38ba8' : '#a6e3a1'
                  }}
                >
                  {log.type === 'error' ? '❌' : '📤'} {log.message}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function (rootNode: HTMLElement, props: PluginProps) {
  render(<Plugin {...props} />, rootNode)
}
