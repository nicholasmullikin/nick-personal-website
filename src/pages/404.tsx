import React from "react"

import { type HeadFC } from "gatsby"
import styled from "styled-components"

import SEO from "~/src/components/seo"
import Layout from "~/src/layouts/layout"

const NotFound = () => {
  return (
    <Layout>
      <Container>
        <TitleWrap>
          <Title>404</Title>
          <Divider />
          <Desc>Page not found</Desc>
        </TitleWrap>
      </Container>
    </Layout>
  )
}

const Container = styled.main`
  display: grid;
  place-items: center;
  min-height: calc(100vh - var(--nav-height) - var(--footer-height));
`

const Divider = styled.div`
  width: 100%;
  height: 4px;
  margin: 1rem 0 1.5rem 0;
  background-color: rgba(255, 255, 255, 0.5);
`

const TitleWrap = styled.div`
  padding: 2rem;
  border-radius: 8px;
  background: #172333db;
  text-align: center;
  z-index: 1;
`

const Title = styled.h1`
  color: white;
  font-size: 8rem;
`

const Desc = styled.h2`
  color: white;
  font-size: 2.5rem;
`

export default NotFound

export const Head: HeadFC = ({ location }) => (
  <SEO title="Not found" pathname={location.pathname} noindex />
)
