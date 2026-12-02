import type { Metadata } from 'next';
import { getMaterials, MaterialRegister } from '@/modules/inventory';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Materials' };

export default async function AdminMaterialsPage() {
  const { materials, moves } = await getMaterials();
  return (
    <Page title="Materials" description="Yarn, backing cloth, frames and packaging: what is in store, what was bought and what was used.">
      <MaterialRegister materials={materials} moves={moves} />
    </Page>
  );
}
