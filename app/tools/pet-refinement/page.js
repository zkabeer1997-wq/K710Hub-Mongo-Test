import ToolPage from "../../../components/tools/ToolPage";
import PetRefinementCalculator from "../PetRefinementCalculator";

export const metadata = { title: "Pet Refinement: Common Marks Calculator" };

export default async function Page({ searchParams }) {
  const params = await searchParams;
  const memberId = typeof params?.member_id === "string" ? params.member_id : "";
  return <ToolPage title="Pet Refinement: Common Marks Calculator" description="Choose your pet, its current band and percentage, and a goal. See how many Common Refinement Marks it takes to get there, band by band." memberId={memberId}><PetRefinementCalculator /></ToolPage>;
}
