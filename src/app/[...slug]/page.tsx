/* eslint-disable @typescript-eslint/no-unused-vars */
import { notFound } from 'next/navigation'
import {
  getFaviconDataUrl,
  getMarkdownFileByUrlPath,
  replaceObsidianEmbeds,
} from '@/lib/google-drive'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkBreaks from 'remark-breaks'
import { Metadata } from 'next'
import { DownloadButton } from '@/components/download-button'

export const dynamic = 'force-dynamic'

type PageProps = {
  params: Promise<{ slug: string[] }>
  searchParams: Promise<{ p?: string }>
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params

  const metadata: Metadata = {}
  const urlPath = slug.join('/')

  const fileData = await getMarkdownFileByUrlPath(urlPath)
  if (fileData) {
    metadata.title = fileData.file.name.replace(/\.md$/i, '')
  }

  const faviconDataUrl = await getFaviconDataUrl()
  if (faviconDataUrl) {
    metadata.icons = {
      icon: faviconDataUrl,
    }
  }

  return metadata
}

export default async function EpisodePage({ params, searchParams }: PageProps) {
  const { slug } = await params
  const urlPath = slug.join('/')

  const fileData = await getMarkdownFileByUrlPath(urlPath)
  if (!fileData) {
    notFound()
  }

  const { p: urlPassword } = await searchParams

  if (fileData.password) {
    if (urlPassword !== fileData.password) {
      notFound()
    }
  }

  const { file, content } = fileData

  const title = file.name.replace(/\.md$/i, '')
  const renderedContent = replaceObsidianEmbeds(content)

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 pt-2">
      <div className="flex w-full max-w-5xl flex-col gap-6">
        <div className="flex w-full flex-col items-end gap-0.5">
          <DownloadButton content={renderedContent} filename={`${title}.md`} />

          <div className="flex w-full items-center justify-center rounded-lg border-2 border-slate-300 p-6 text-center">
            <h1 className="text-center font-title text-3xl font-bold ">
              {title}
            </h1>
          </div>
        </div>

        <article className="prose prose-slate mx-auto w-full max-w-none rounded-lg border-2 border-slate-300 p-6">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkBreaks]}
            components={{
              br: ({ node: _, ...props }) => (
                <span {...props} className="my-4 block" />
              ),
              del: ({ node: _, ...props }) => (
                <del {...props} className="line-through" />
              ),
              ul: ({ node: _, ...props }) => (
                <ul {...props} className="ml-1 list-disc" />
              ),
              ol: ({ node: _, ...props }) => (
                <ol {...props} className="ml-1 list-decimal" />
              ),
              img: ({ src, alt, ...props }) => {
                let maxWidth: string | undefined

                if (src) {
                  try {
                    const url = new URL(src, 'http://localhost')
                    const w = url.searchParams.get('w')
                    if (w) {
                      const n = parseInt(w, 10)
                      if (!Number.isNaN(n) && n > 0) {
                        maxWidth = `${n}px`
                      }
                    }
                  } catch {}
                }

                return (
                  <img
                    src={src}
                    alt={alt ?? ''}
                    {...props}
                    className="mx-auto my-4 block h-auto rounded-md shadow-sm"
                    style={{
                      maxWidth: maxWidth ?? '100%',
                    }}
                  />
                )
              },
            }}
          >
            {renderedContent}
          </ReactMarkdown>
        </article>
      </div>
    </div>
  )
}
