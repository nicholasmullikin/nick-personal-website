import React, { useEffect, useMemo, useRef, useState } from "react"

import { graphql, useStaticQuery } from "gatsby"
import { GatsbyImage, getSrc, type IGatsbyImageData } from "gatsby-plugin-image"
import styled from "styled-components"

import type Post from "~/src/types/Post"

interface CenteredImgProperties extends Pick<Post, "alt"> {
  src: Post["thumbnail"]
  loading?: "eager" | "lazy"
}

const DEFAULT_ALT = "Thumbnail Image"

const CenteredImg: React.FC<CenteredImgProperties> = ({
  src,
  alt,
  loading = "eager",
}) => {
  const data = useStaticQuery<Queries.Query>(graphql`
    query CenteredImg {
      allImageSharp {
        edges {
          node {
            id
            gatsbyImageData(
              layout: CONSTRAINED
              aspectRatio: 1.77
              width: 480
              placeholder: BLURRED
            )
          }
        }
      }
    }
  `)

  const image = useMemo(() => {
    const imageSharp = data.allImageSharp.edges.find(
      edge => edge.node.id === src,
    )
    return imageSharp?.node.gatsbyImageData as IGatsbyImageData
  }, [src, data.allImageSharp.edges])

  // Native lazy loading can fetch several screens of thumbnails on a cold visit.
  const root = useRef<HTMLDivElement>(null)
  const [nearby, setNearby] = useState(false)
  useEffect(() => {
    if (loading === "eager" || nearby || !root.current) return
    if (!("IntersectionObserver" in window)) {
      setNearby(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNearby(true)
      },
      { rootMargin: "160px" },
    )
    observer.observe(root.current)
    return () => observer.disconnect()
  }, [loading, nearby])

  return (
    <ThumbnailWrapper ref={root}>
      <InnerWrapper
        style={
          loading === "lazy" && !nearby && image?.placeholder?.fallback
            ? {
                backgroundImage: `url(${image.placeholder.fallback})`,
                backgroundSize: "cover",
              }
            : undefined
        }
      >
        {loading === "eager" || nearby ? (
          <GatsbyImage
            image={image}
            loading="eager"
            alt={alt ?? DEFAULT_ALT}
            sizes="(min-width: 768px) 480px, 100vw"
          />
        ) : (
          <noscript>
            <img
              loading="lazy"
              style={{ width: "100%" }}
              src={getSrc(image)}
              alt={alt ?? DEFAULT_ALT}
            />
          </noscript>
        )}
      </InnerWrapper>
    </ThumbnailWrapper>
  )
}

export const ThumbnailWrapper = styled.div`
  position: relative;
  width: 100%;
  &::after {
    content: "";
    display: block;
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    background-color: var(--color-dimmed);
    transition: 0.3s ease;
  }
`

const InnerWrapper = styled.div`
  overflow: hidden;
  aspect-ratio: 1.77;
`

export default React.memo(CenteredImg)
