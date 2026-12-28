import SiteFooter from '@/components/SiteFooter'
import ShopSidebar from '@/components/ShopSidebar'
import { getShopNavigation } from '@/lib/shopProducts'

export const revalidate = 86400

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const { categories, subcategoriesByCategory } = await getShopNavigation()

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1 px-4 py-6 md:px-6 md:py-10" style={{ backgroundColor: '#EADFD8' }}>
        <div className="mx-auto flex max-w-[1200px] flex-col gap-[14px] md:flex-row md:items-start">
          <ShopSidebar categories={categories} subcategoriesByCategory={subcategoriesByCategory} />
          <div className="flex min-w-0 flex-1 flex-col gap-[14px]">{children}</div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
