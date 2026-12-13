import type { methods, allocations, basicCarTypes, ppRanges, themes, categories, carTypes, drivetrains, aspirations, tireTypes, tireCompounds } from './catalogs.ts';
import type { manufacturers } from './manufacturers.ts';

type IdOf<T extends readonly { id: string }[]> = T[number]['id'];
export type Selection<Id extends string> = 'all' | [Id, ...Id[]];
export type Limit = number | null;

export interface EditorState {
  method: IdOf<typeof methods>;
  allocation: IdOf<typeof allocations>;
  basic: { carTypes: IdOf<typeof basicCarTypes>; basePp: number; ppRange: IdOf<typeof ppRanges> };
  theme: { theme: IdOf<typeof themes> };
  advanced: {
    category: IdOf<typeof categories>;
    maximumCars: number;
    carTypes: Selection<IdOf<typeof carTypes>>;
    manufacturers: Selection<IdOf<typeof manufacturers>>;
    minimumPp: Limit;
    ppLimit: Limit;
    yearLower: Limit;
    yearUpper: Limit;
    drivetrain: Selection<IdOf<typeof drivetrains>>;
    aspiration: Selection<IdOf<typeof aspirations>>;
    tireType: IdOf<typeof tireTypes>;
    tireCompound: IdOf<typeof tireCompounds>;
    bop: boolean;
  };
}
