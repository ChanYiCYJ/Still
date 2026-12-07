import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

const globalStyles = `
html,
body {
  height: 100%;
}

/* Dynamic viewport height keeps the shell above the browser toolbar on
   mobile. Older browsers fall back to the 100% chain above. */
@supports (height: 100dvh) {
  html {
    height: 100dvh;
  }
}

body {
  margin: 0;
  overflow: hidden;
  overscroll-behavior-y: none;
  font-family: 'Manrope_400Regular', -apple-system, BlinkMacSystemFont, 'Segoe UI',
    'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

::selection {
  background: rgba(166, 181, 160, 0.35);
}

:focus-visible {
  outline: 2px solid rgba(101, 117, 97, 0.55);
  outline-offset: 3px;
}

#root {
  height: 100%;
}
`;

/**
 * Custom document for the static web export.
 *
 * `viewport-fit=cover` lets the safe-area insets reach the app on notched
 * devices, while the CSS height chain replaces the former 100vh shell that
 * sat underneath the collapsible toolbar in mobile browsers.
 */
export default function Root({ children }: PropsWithChildren) {
  // Required for static rendering: carries the document attributes and the
  // injected asset nodes (including the web JS bundle) into the document.
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <ScrollViewStyleReset />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=window.location.pathname;if(/\\.html$/.test(p)){var n=p.replace(/\\.html$/,'');if(n==='/index'||n==='')n='/';window.history.replaceState(window.history.state,'',n+window.location.search+window.location.hash);}}catch(e){}})();`,
          }}
        />
        {headNodes}
        <style dangerouslySetInnerHTML={{ __html: globalStyles }} />
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
