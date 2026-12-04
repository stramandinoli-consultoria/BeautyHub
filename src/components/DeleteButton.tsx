import { deleteSimple } from "@/app/actions/admin";

export function DeleteButton({ model, id, back }: { model: string; id: number; back: string }) {
  return (
    <form action={deleteSimple} className="inline">
      <input type="hidden" name="model" value={model} /><input type="hidden" name="id" value={id} /><input type="hidden" name="back" value={back} />
      <button className="text-red-600">Excluir</button>
    </form>
  );
}
