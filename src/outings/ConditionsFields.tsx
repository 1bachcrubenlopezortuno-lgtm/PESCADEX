import { ChipChoice } from '../ui/ChipChoice';
import { SKY, WATER, WIND, type Conditions } from './conditions';

export function ConditionsFields({ value, onChange }: { value: Conditions; onChange(c: Conditions): void }) {
  return (
    <>
      <ChipChoice label="El cielo" options={SKY} value={value.sky} onChange={(sky) => onChange({ ...value, sky })} />
      <ChipChoice label="El viento" options={WIND} value={value.wind} onChange={(wind) => onChange({ ...value, wind })} />
      <ChipChoice label="El agua" options={WATER} value={value.water} onChange={(water) => onChange({ ...value, water })} />
    </>
  );
}
