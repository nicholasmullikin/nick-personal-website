import { useEffect, useState } from "react"

import type Post from "~/src/types/Post"

interface UseInfiniteScrollProperties {
  posts: Post[]
  scrollEdgeRef: React.RefObject<HTMLDivElement | null>
  maxPostNum: number
  offsetY: number
}

const useInfiniteScroll = ({
  posts,
  scrollEdgeRef,
  maxPostNum: maxPostNumber = 10,
  offsetY = 400,
}: UseInfiniteScrollProperties) => {
  const [visibleCount, setVisibleCount] = useState(maxPostNumber)
  const currentList = posts.slice(0, visibleCount)
  const hasMore = currentList.length < posts.length

  useEffect(() => {
    const scrollEdgeElement = scrollEdgeRef.current
    if (!scrollEdgeElement || !hasMore) return

    const option = {
      rootMargin: `0px 0px ${offsetY}px 0px`,
      threshold: [0],
    }

    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisibleCount(count => count + maxPostNumber)
      }
    }, option)

    observer.observe(scrollEdgeElement)

    return () => observer.disconnect()
  }, [hasMore, maxPostNumber, offsetY, scrollEdgeRef, visibleCount])

  return currentList
}

export default useInfiniteScroll
