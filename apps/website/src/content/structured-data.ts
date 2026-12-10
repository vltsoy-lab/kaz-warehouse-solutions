import { catalog, publishedValue } from "./catalog";
import { rentalQuestions } from "./guides";
import { canonicalUrl } from "./publication";

export function pageGraph(path: string, breadcrumbs: ReadonlyArray<readonly [string, string]> = []) {
  const url = canonicalUrl(path);
  if (!url) return null;

  const graph: Record<string, unknown>[] = [];
  const organizationId = new URL("/#organization", url).href;
  const brand = publishedValue(catalog.brand);

  if (path === "/" && brand) {
    const logo = publishedValue(catalog.logo);
    graph.push({
      "@type": "Organization",
      "@id": organizationId,
      name: brand,
      url: url.href,
      ...(logo ? { logo: new URL(logo.src, url).href } : {}),
    });
  }

  if (breadcrumbs.length > 1) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map(([href, name], index) => ({
        "@type": "ListItem",
        position: index + 1,
        name,
        item: new URL(href, url).href,
      })),
    });
  }

  if (path === "/faq") {
    graph.push({
      "@type": "FAQPage",
      "@id": url.href,
      inLanguage: "ru",
      mainEntity: rentalQuestions.map(({ question, answer }) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    });
  }

  const location = path === "/location" && publishedValue(catalog.location);
  if (location) {
    graph.push({
      "@type": "Place",
      "@id": `${url.href}#warehouse`,
      name: "Складской комплекс",
      address: location.address,
      geo: { "@type": "GeoCoordinates", latitude: location.latitude, longitude: location.longitude },
    });
  }

  const services = path === "/services" && publishedValue(catalog.services);
  if (services) {
    graph.push(...services.map(({ title, description }) => ({
      "@type": "Service", name: title, description, url: url.href, provider: { "@id": organizationId },
    })));
  }

  return graph.length ? { "@context": "https://schema.org", "@graph": graph } : null;
}
