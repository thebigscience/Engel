/**
 * Laberintos predefinidos de la Arena Maze. Escenarios de aprendizaje diseñados para
 * mostrar una idea concreta; no son laberintos de una competencia oficial.
 */
import { mazeFromRows, type Maze } from "@/simulators/maze";

export interface MazePreset {
  id: string;
  name: string;
  idea: string;
  build(): Maze;
}

export const MAZE_PRESETS: MazePreset[] = [
  {
    id: "isla",
    name: "Isla",
    idea: "La meta está dentro de un anillo de paredes que no toca el borde: seguir la pared exterior da vueltas para siempre.",
    build: () =>
      mazeFromRows(
        ["#########", "#       #", "# ##### #", "# #   # #", "# # # # #", "# #   # #", "# # ### #", "#       #", "#########"],
        { x: 2, y: 2 },
      ),
  },
  {
    id: "pasillos",
    name: "Pasillos con atajo",
    idea: "Hay dos caminos a la meta. Explorar primero y planear después encuentra el más corto.",
    build: () =>
      mazeFromRows(
        [
          "#############",
          "#     #     #",
          "# ### # ### #",
          "# #       # #",
          "# # ##### # #",
          "#   #   #   #",
          "### # # # ###",
          "#     #     #",
          "#############",
        ],
        { x: 5, y: 3 },
      ),
  },
];
