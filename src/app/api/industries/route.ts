import { listIndustries } from "@/services/repository";

export async function GET() {
  const industries = await listIndustries();
  return Response.json({ industries: industries.map(({ id, name }) => ({ id, name })) });
}
