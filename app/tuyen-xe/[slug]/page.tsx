
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type ServicePoint = {
  id: string;
  name: string;
};

type RoutePoint = {
  id: string;
  name: string;
  sequence: number;
  servicePoints: ServicePoint[];
};

type WebsiteRoute = {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  imageUrl: string | null;
  bannerUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  route: {
    id: string;
    name: string;
    routePoints: RoutePoint[];
  };
};

type PageProps = {
  params: Promise<{ slug: string }>;
};

// Lấy danh sách tuyến xe đã xuất bản từ Backend.
async function getPublishedRoutes(): Promise<WebsiteRoute[]> {
  const apiUrl = process.env.INTERNAL_API_URL?.replace(/\/+$/, "");

  if (!apiUrl) {
    throw new Error("Chưa cấu hình INTERNAL_API_URL");
  }

  const response = await fetch(
    `${apiUrl}/routes/website/published`,
    { next: { revalidate: 60 } },
  );

  if (!response.ok) {
    throw new Error("Không thể tải danh sách tuyến xe");
  }

  const data: unknown = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Dữ liệu tuyến xe không hợp lệ");
  }

  return data as WebsiteRoute[];
}

// Tìm tuyến xe đã xuất bản theo slug.
async function getRouteBySlug(slug: string): Promise<WebsiteRoute | null> {
  const routes = await getPublishedRoutes();

  return routes.find((route) => route.slug === slug) || null;
}

// Chuẩn hóa URL ảnh cho cả môi trường local và production.
function getImageUrl(image: string | null): string {
  if (!image) return "";

  if (/^https?:\/\//i.test(image)) {
    try {
      const url = new URL(image);

      if (
        url.hostname === "localhost" ||
        url.hostname === "127.0.0.1"
      ) {
        const imagePath = `${url.pathname}${url.search}${url.hash}`;

        if (process.env.NODE_ENV === "production") {
          return imagePath;
        }

        const apiUrl = process.env.INTERNAL_API_URL?.replace(/\/+$/, "");

        return apiUrl ? `${apiUrl}${imagePath}` : imagePath;
      }

      return image;
    } catch {
      return image;
    }
  }

  const imagePath = image.startsWith("/") ? image : `/${image}`;

  if (process.env.NODE_ENV === "production") {
    return imagePath;
  }

  const apiUrl = process.env.INTERNAL_API_URL?.replace(/\/+$/, "");

  return apiUrl ? `${apiUrl}${imagePath}` : imagePath;
}

// Tạo metadata SEO cho trang chi tiết tuyến xe.
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const route = await getRouteBySlug(slug);

  if (!route) {
    return {
      title: "Không tìm thấy tuyến xe | Hải Định",
    };
  }

  const title = route.seoTitle || route.title;
  const description =
    route.seoDescription || route.shortDescription || route.title;

  return {
    title,
    description,
    alternates: {
      canonical: `/tuyen-xe/${route.slug}`,
    },
    openGraph: {
      title,
      description,
      images: route.bannerUrl || route.imageUrl
        ? [getImageUrl(route.bannerUrl || route.imageUrl)]
        : [],
      type: "website",
    },
  };
}

// Hiển thị trang chi tiết tuyến xe Hải Định.
export default async function RouteDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const route = await getRouteBySlug(slug);

  if (!route) {
    notFound();
  }

  const bannerImage = getImageUrl(route.bannerUrl || route.imageUrl);
  const contentImage = getImageUrl(route.imageUrl);

  const routePoints = [...(route.route?.routePoints || [])].sort(
    (a, b) => a.sequence - b.sequence,
  );

  return (
    <main className="min-h-screen overflow-hidden bg-white text-gray-900">
      {/* HERO BANNER */}
      <section className="relative isolate min-h-[490px] overflow-hidden bg-gray-950 sm:min-h-[560px] lg:min-h-[620px]">
        {bannerImage && (
          <img
            src={bannerImage}
            alt={route.title}
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />
        )}

        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/55 to-black/20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

        <div className="mx-auto flex min-h-[490px] max-w-7xl flex-col justify-between px-4 pb-12 pt-7 sm:min-h-[560px] sm:px-6 sm:pb-16 lg:min-h-[620px] lg:px-8">
          <nav aria-label="Điều hướng" className="text-sm text-white/70">
            <Link href="/" className="transition hover:text-white">
              Trang chủ
            </Link>
            <span className="mx-2 text-white/40">/</span>
            <Link href="/#san-pham-dich-vu" className="transition hover:text-white">
              Tuyến xe
            </Link>
            <span className="mx-2 text-white/40">/</span>
            <span className="text-white">{route.title}</span>
          </nav>

          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-white backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              Hải Định Express
            </div>

            <h1 className="mt-6 text-4xl font-black leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {route.title}
            </h1>

            {route.shortDescription && (
              <p className="mt-6 max-w-2xl text-base leading-8 text-white/80 sm:text-lg">
                {route.shortDescription}
              </p>
            )}

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/#quick-booking"
                className="inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-red-600 px-8 text-sm font-extrabold text-white shadow-xl shadow-red-950/30 transition hover:-translate-y-0.5 hover:bg-red-700"
              >
                ĐẶT VÉ NGAY
                <span aria-hidden="true">→</span>
              </Link>

              <Link
                href="/#quick-booking"
                className="inline-flex min-h-14 items-center justify-center rounded-xl border border-white/40 bg-white/10 px-8 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                Tìm chuyến xe
              </Link>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-red-700 via-red-500 to-transparent" />
      </section>

      {/* INTRODUCTION */}
      <section className="relative z-10 mx-auto -mt-5 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-gray-200/60 sm:p-8 lg:grid-cols-[1fr_320px] lg:gap-12 lg:p-10">
          <div>
            <div className="flex items-center gap-3">
              <span className="h-1 w-10 rounded-full bg-red-600" />
              <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-red-600">
                Giới thiệu hành trình
              </span>
            </div>

            <h2 className="mt-5 text-2xl font-black leading-tight text-gray-900 sm:text-3xl">
              Khám phá tuyến xe {route.title}
            </h2>

            {route.description ? (
              <div className="mt-5 whitespace-pre-wrap break-words text-[15px] leading-8 text-gray-600">
                {route.description}
              </div>
            ) : (
              <p className="mt-5 text-[15px] leading-8 text-gray-600">
                Liên hệ Hải Định để được tư vấn thông tin chi tiết về hành trình.
              </p>
            )}
          </div>

          <aside className="flex flex-col justify-between rounded-2xl bg-gray-950 p-6 text-white sm:p-7">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-red-400">
                Tuyến xe khai thác
              </span>

              <h3 className="mt-4 text-xl font-extrabold leading-snug">
                {route.route?.name || route.title}
              </h3>

              <div className="mt-6 space-y-4 border-t border-white/15 pt-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-white/60">Số điểm trên lộ trình</span>
                  <span className="text-lg font-extrabold">
                    {routePoints.length}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-white/60">Đơn vị vận hành</span>
                  <span className="text-sm font-bold">Hải Định</span>
                </div>
              </div>
            </div>

            <Link
              href="/#quick-booking"
              className="mt-8 inline-flex min-h-12 items-center justify-center rounded-xl bg-red-600 px-5 text-sm font-extrabold text-white transition hover:bg-red-700"
            >
              Tìm chuyến phù hợp
            </Link>
          </aside>
        </div>
      </section>

      {/* ROUTE IMAGE */}
      {contentImage && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-red-600">
                Đồng hành cùng Hải Định
              </span>

              <h2 className="mt-4 text-3xl font-black leading-tight text-gray-900 sm:text-4xl">
                Mỗi hành trình, một trải nghiệm trọn vẹn
              </h2>

              <p className="mt-5 text-base leading-8 text-gray-600">
                Chủ động lựa chọn chuyến đi và điểm đón phù hợp với hành trình của bạn.
                Hải Định sẵn sàng hỗ trợ thông tin và đặt vé.
              </p>

              <Link
                href="/#quick-booking"
                className="mt-7 inline-flex min-h-12 items-center justify-center rounded-xl bg-gray-950 px-7 text-sm font-bold text-white transition hover:bg-red-700"
              >
                Khám phá chuyến xe
              </Link>
            </div>

            <div className="relative">
              <div className="absolute -bottom-4 -left-4 h-2/3 w-2/3 rounded-3xl bg-red-100" />
              <div className="relative overflow-hidden rounded-3xl bg-gray-100 shadow-xl">
                <img
                  src={contentImage}
                  alt={route.title}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ROUTE ITINERARY */}
      {routePoints.length > 0 && (
        <section className="bg-gray-50 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-red-600">
                Hành trình di chuyển
              </span>

              <h2 className="mt-4 text-3xl font-black text-gray-900 sm:text-4xl">
                Lộ trình tuyến xe
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-500 sm:text-base">
                Các điểm trên hành trình được sắp xếp theo thứ tự di chuyển.
              </p>
            </div>

            <div className="mx-auto mt-12 max-w-3xl">
              <div className="relative">
                <div className="absolute bottom-8 left-[19px] top-8 w-px bg-red-200 sm:left-[23px]" />

                <div className="space-y-5">
                  {routePoints.map((point, index) => (
                    <div key={point.id} className="relative flex gap-5 sm:gap-7">
                      <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-4 border-white bg-red-600 text-xs font-black text-white shadow-md sm:h-12 sm:w-12">
                        {String(index + 1).padStart(2, "0")}
                      </div>

                      <div className="min-w-0 flex-1 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-red-200 hover:shadow-md sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h3 className="text-base font-extrabold text-gray-900 sm:text-lg">
                            {point.name}
                          </h3>

                          {index === 0 && (
                            <span className="rounded-full bg-green-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-green-700">
                              Điểm đầu
                            </span>
                          )}

                          {index === routePoints.length - 1 && (
                            <span className="rounded-full bg-red-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-red-700">
                              Điểm cuối
                            </span>
                          )}
                        </div>

                        {point.servicePoints?.length > 0 && (
                          <div className="mt-4 border-t border-gray-100 pt-4">
                            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">
                              Các điểm đón / trả
                            </p>

                            <div className="flex flex-wrap gap-2">
                              {point.servicePoints.map((servicePoint) => (
                                <span
                                  key={servicePoint.id}
                                  className="rounded-lg bg-gray-50 px-3 py-2 text-xs font-medium text-gray-600"
                                >
                                  {servicePoint.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* FINAL BOOKING CTA */}
      <section className="relative isolate overflow-hidden bg-gray-950 py-16 sm:py-20">
        <div className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-red-600/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 -z-10 h-80 w-80 rounded-full bg-red-600/10 blur-3xl" />

        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <span className="inline-flex rounded-full border border-red-400/30 bg-red-500/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-red-300">
            Hải Định Express
          </span>

          <h2 className="mt-6 text-3xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">
            Sẵn sàng cho hành trình tiếp theo?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/65 sm:text-base">
            Chủ động tìm chuyến, lựa chọn hành trình và đặt vé cùng Hải Định.
          </p>

          <Link
            href="/#quick-booking"
            className="mt-8 inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-red-600 px-9 text-sm font-extrabold text-white shadow-xl shadow-red-950/30 transition hover:-translate-y-0.5 hover:bg-red-700"
          >
            ĐẶT VÉ NGAY
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
