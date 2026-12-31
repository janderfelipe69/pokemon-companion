import { SelectField } from "@/components/ui/SelectField";
import { typeInfo } from "@/config/pokemonTypes";
import { POKEMON_TYPES, type PokemonType } from "@/types/pokemon";

type TypeSelectProps = {
  label: string;
  value: PokemonType | "";
  onChange: (value: PokemonType | "") => void;
};

export function TypeSelect({ label, value, onChange }: TypeSelectProps) {
  return (
    <SelectField label={label} value={value} onChange={(v) => onChange(v as PokemonType | "")}>
      <option value="">Todos os tipos</option>
      {POKEMON_TYPES.map((type) => (
        <option key={type} value={type}>
          {typeInfo[type].label}
        </option>
      ))}
    </SelectField>
  );
}
