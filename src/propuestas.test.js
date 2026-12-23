import { it, expect, vi } from "vitest";
// La regla de Firestore compara proposedRoutine y progressionPlan al aceptar o
// rechazar: los dos tienen que estar siempre, en null el que no va.
const escrito = vi.hoisted(() => []);
vi.mock("./firebase.js", () => ({ db: {}, auth: {} }));
vi.mock("firebase/firestore", async (original) => ({ ...(await original()), collection: () => ({}), addDoc: async (_c, d) => { escrito.push(d); return { id: "x" }; } }));

it("toda propuesta del entrenador lleva los dos campos", async () => {
  const { createRoutineProposal, createProgressionProposal } = await import("./social.js");
  await createRoutineProposal("profe", "ana", { name: "R", days: {} });
  await createProgressionProposal("profe", "ana", [{ exerciseId: "a" }]);
  expect(escrito[0].progressionPlan).toBeNull();
  expect(escrito[0].proposedRoutine).toEqual({ name: "R", days: {} });
  expect(escrito[1].proposedRoutine).toBeNull();
  expect(escrito[1].progressionPlan).toEqual([{ exerciseId: "a" }]);
});
