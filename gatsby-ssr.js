const React = require("react")
const meta = require("./gatsby-meta-config")

const preview = "resources/earth/opening-preview.js"
const version = require("./static/harp/earth-build.json").assets[preview].slice(
  0,
  12,
)

exports.onRenderBody = ({
  setHtmlAttributes,
  setPreBodyComponents,
  setHeadComponents,
  pathname,
  loadPageDataSync,
}) => {
  setHtmlAttributes({ lang: meta.lang || "en" })
  setHeadComponents([
    React.createElement("script", {
      key: "earth-preview",
      id: "earth-preview",
      defer: true,
      src: `/harp/${preview}?v=${version}`,
    }),
  ])
  // Let the browser discover this route's data before Gatsby starts its loader.
  if (process.env.NODE_ENV === "production" && loadPageDataSync) {
    const page = loadPageDataSync(pathname)
    const slug = pathname.replace(/^\/|\/$/g, "") || "index"
    const data = [
      "app-data",
      slug + "/page-data",
      ...page.staticQueryHashes.map(hash => "sq/d/" + hash),
    ]
    setHeadComponents(
      data.map(name =>
        React.createElement("link", {
          key: name,
          rel: "preload",
          as: "fetch",
          crossOrigin: "anonymous",
          href: `/page-data/${name}.json`,
        }),
      ),
    )
  }
  setPreBodyComponents([
    React.createElement("script", {
      key: "theme-init",
      dangerouslySetInnerHTML: {
        __html: `
          document.getElementById("earth-preview").addEventListener("load", () => {
            const canvas = document.querySelector("canvas[data-earth-opening]");
            if (!canvas || canvas.dataset.flightMs !== undefined) return;
            if (canvas.closest("[data-earth-background]")) {
              const { allowed, enabled } = (${backgroundMotion})("${preferenceKey}");
              if (!allowed || !enabled) return;
            }
            window.drawEarthOpening?.(canvas);
          }, { once: true });
          (() => {    
            window.__onThemeChange = function() {};      

            function applyTheme(newTheme) {
              window.__theme = newTheme;                  
              document.body.className = newTheme;
              document.body.dataset.theme = newTheme;                 
              window.__onThemeChange(newTheme);                
            }

            let preferredTheme

            try {
              preferredTheme = localStorage.getItem('theme')
            } catch (err) {}

            window.__setPreferredTheme = newTheme => {
              preferredTheme = newTheme
              applyTheme(newTheme)

              try {
                localStorage.setItem('theme', newTheme)
              } catch (err) {}
            }

            let darkQuery = window.matchMedia('(prefers-color-scheme: dark)')

            darkQuery.addEventListener('change', e => {
              if (!preferredTheme) applyTheme(e.matches ? 'dark' : 'light')
            })

            applyTheme(preferredTheme || (darkQuery.matches ? 'dark' : 'light'))
          })()
        `,
      },
    }),
  ])
}

const {
  EarthBackgroundRoot,
  backgroundMotion,
  preferenceKey,
} = require("./src/components/earthBackground")
exports.wrapPageElement = ({ element, props }) =>
  React.createElement(
    EarthBackgroundRoot,
    { pathname: props.location.pathname },
    element,
  )
