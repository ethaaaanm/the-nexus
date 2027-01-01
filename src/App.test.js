import { fireEvent, render, screen, within } from "@testing-library/react";
import { addDoc, getDocs } from "firebase/firestore";
import App from "./App";

// Never touch the real database from a test.
jest.mock("./firebaseConfig", () => ({ app: {}, db: {} }));
jest.mock("firebase/firestore", () => ({
  collection: (_db, name) => name,
  getDocs: jest.fn(),
  doc: jest.fn(), addDoc: jest.fn(), setDoc: jest.fn(), updateDoc: jest.fn(), deleteDoc: jest.fn(), writeBatch: jest.fn(),
}));
let mockUser = null;
jest.mock("firebase/auth", () => ({
  getAuth: () => ({}),
  onAuthStateChanged: (_auth, callback) => { callback(mockUser); return () => {}; },
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
}));

const PTS = "Points (PTS)";
const player = (id, points, blocks) => ({
  id, playerName: id, teamID: "GEN1", Age: "20", Height: "6'0", Stats: {},
  seasonAverages: { 2025: { Basketball: { "Games Played (GP)": 1, [PTS]: points, "Blocks (BLK)": blocks } } },
});
const data = {
  teams: [{ id: "GEN1", name: "Genesis", abbrev: "GEN", record: "1-3-0" }, { id: "REF1", name: "Refined", abbrev: "REF", record: "3-1-0" },
    ...["Praxis", "Eikon", "Pistis", "Kletos"].map((name) => ({ id: name.slice(0, 3).toUpperCase(), name, abbrev: name.slice(0, 3).toUpperCase() }))],
  schedule: [
    // Genesis win this game despite the worse record.
    { id: "g1", year: "2025", month: "June", date: "06/13 | 7:00 PM", sport: "Basketball", video: "",
      team1: { id: "GEN1", scores: ["73"], recordAtTime: "1-3-0" }, team2: { id: "REF1", scores: ["60"], recordAtTime: "3-1-0" } },
    { id: "g2", year: "2026", month: "June", date: "06/05 | 7:00 PM", sport: "Volleyball", video: "",
      phase: "Bonus", points: 2, winner: 0, team1: { ids: ["PRA", "EIK"] }, team2: { ids: ["PIS", "KLE"] } },
  ],
  seasons: [{ id: "2025", teamIds: ["GEN1", "REF1"], current: true }, { id: "2026", teamIds: ["PRA", "EIK", "PIS", "KLE"], attendance: { PIS: 5, EIK: 4 } }],
  announcements: [],
  players: [player("Second", "9.0", "0.0"), player("First", "20.0", "1.0")],
};

const open = (path, user = null) => {
  mockUser = user;
  window.history.pushState({}, "", path);
  return render(<App />);
};

beforeEach(() => {
  getDocs.mockImplementation(async (name) => ({
    docs: data[name].map(({ id, ...fields }) => ({ id, data: () => fields })),
  }));
});

test("home styles the real loser, even when they have the better record", async () => {
  const { container } = open("/");
  expect(await screen.findByText("73")).not.toHaveClass("team-loser");
  expect(screen.getByText("60")).toHaveClass("team-loser");
  expect(container.querySelectorAll(".schedule-item")).toHaveLength(1); // 2026 stays out
});

test("home loads each list from the database once", async () => {
  getDocs.mockClear();
  open("/");
  await screen.findByText("73");
  expect(getDocs.mock.calls.map(([name]) => name).sort()).toEqual(["announcements", "players", "schedule", "seasons", "teams"]);
});

test("stats ranks players and labels the season it is showing", async () => {
  const { container } = open("/stats");
  fireEvent.click((await screen.findAllByAltText("Basketball Button"))[0]);
  await screen.findAllByText("Second");
  const names = [...container.querySelectorAll(".player-card")].map((card) => within(card).getByText(/First|Second/).textContent);
  expect(names).toEqual(["First", "Second"]);
  expect(screen.getAllByText("2025 Season").length).toBeGreaterThan(0);
});

test.each(["/admin", "/input-stats"])("%s asks visitors for the password", (path) => {
  open(path);
  expect(screen.getByLabelText("League password")).toBeInTheDocument();
  expect(screen.queryByText("Admin Panel")).not.toBeInTheDocument();
  expect(screen.queryByText("Add Player")).not.toBeInTheDocument();
});

test("switching to 2026 shows combined teams, points and the attendance bonus", async () => {
  const { container } = open("/");
  fireEvent.change(await screen.findByLabelText("Season"), { target: { value: "2026" } });
  expect(await screen.findByText("Praxis + Eikon")).toBeInTheDocument();
  expect(screen.getByText("Pistis + Kletos").closest(".team-row")).toHaveClass("team-loser");
  expect(screen.queryByText("73")).not.toBeInTheDocument();
  const table = [...container.querySelectorAll(".current-teams .team-row")].map((row) => row.textContent);
  expect(table[0]).toContain("2 pts, 1-0-0");
  expect(table.find((row) => row.includes("Pistis"))).toContain("1 pts, 0-1-0");
  expect(screen.getByText(/best attendance: Pistis/)).toBeInTheDocument();
});

test("works with 2025 alone if there is no seasons list yet", async () => {
  const normal = getDocs.getMockImplementation();
  getDocs.mockImplementation(async (name) => { if (name === "seasons") throw new Error("denied"); return normal(name); });
  const quiet = jest.spyOn(console, "error").mockImplementation(() => {});
  open("/");
  expect(await screen.findByText("73")).toBeInTheDocument();
  expect(screen.queryByLabelText("Season")).not.toBeInTheDocument();
  quiet.mockRestore();
});

test("the scorekeeper can edit a score, commas included", async () => {
  open("/admin", { uid: "x" });
  fireEvent.click((await screen.findAllByTitle("Edit Schedule"))[0]);
  const input = await screen.findByDisplayValue("73");
  fireEvent.change(input, { target: { value: "73, " } });
  expect(input).toHaveValue("73, ");
  fireEvent.change(input, { target: { value: "73" } });
  expect(input).toHaveValue("73");
});

test("the scorekeeper can add a combined-team game", async () => {
  window.confirm = () => true;
  window.alert = jest.fn();
  open("/admin", { uid: "x" });
  const choose = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  await screen.findByText("Praxis", { selector: "h3" });
  choose("Season:", "2026");
  choose("Sport:", "Softball");
  choose("Date and time:", "08/21 | 6:30 PM");
  choose("Points for a win:", "2");
  choose("Side 1:", "PRA");
  fireEvent.click(screen.getByRole("button", { name: "Add Game" }));
  expect(addDoc).not.toHaveBeenCalled(); // side 2 is missing
  choose("Side 1 partner (optional):", "EIK");
  choose("Side 2:", "PIS");
  choose("Side 2 partner (optional):", "KLE");
  choose("Winner, if you don't have the scores:", "0");
  fireEvent.click(screen.getByRole("button", { name: "Add Game" }));
  expect(addDoc).toHaveBeenCalledWith("schedule", expect.objectContaining({
    year: "2026", month: "August", points: 2, winner: 0,
    team1: { ids: ["PRA", "EIK"], scores: [] }, team2: { ids: ["PIS", "KLE"], scores: [] },
  }));
  expect(await screen.findByText("Admin Panel")).toBeInTheDocument();
});

test("the scorekeeper can open a player's stats", async () => {
  open("/input-stats", { uid: "x" });
  fireEvent.click(await screen.findByText("First"));
  expect(await screen.findByText("Save Stats")).toBeInTheDocument();
});
