
import { getCameraCatalogue } from '@/lib/data';
import HomePageClient from '@/app/home-page-client';

export default async function MapPage() {
    const { cameras, stale } = await getCameraCatalogue();
    return <HomePageClient cameras={cameras} catalogueStale={stale} />;
}
