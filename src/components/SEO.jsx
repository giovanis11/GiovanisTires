import { pageSchemas, seoPages } from "../constants/seoData";

export default function PageMetadata({ page }) {
  const { title, description, canonicalUrl, imageUrl, type = "website", robots } = seoPages[page];
  const schema = pageSchemas[page];

  return (
    <>
      <title>{title}</title>
      {robots && <meta name="robots" content={robots} />}
      {description && <meta name="description" content={description} />}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
      {imageUrl && (
        <>
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta property="og:url" content={canonicalUrl} />
          <meta property="og:image" content={imageUrl} />
          <meta property="og:type" content={type} />
          <meta property="og:locale" content="el_GR" />
          <meta name="twitter:card" content="summary_large_image" />
        </>
      )}
      {schema && <script type="application/ld+json">{JSON.stringify(schema).replace(/</g, "\\u003c")}</script>}
    </>
  );
}
