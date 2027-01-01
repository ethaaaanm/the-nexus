import { fireEvent, render, screen, within } from "@testing-library/react";
import { getDocs } from "firebase/firestore";
import App from "./App";

// Never touch the real database from a test.
jest.mock("./firebaseConfig", () => ({ app: {}, db: {} }));
jest.mock("firebase/firestore", () => ({
  collection: (_db, name) => name,
  getDocs: jest.fn(),
  doc: jest.fn(), addDoc: jest.fn(), setDoc: jest.fn(), updateDoc: jest.fn(), deleteDoc: jest.fn(),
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
  teams: [{ id: "GEN1", name: "Genesis", abbrev: "GEN", record: "1-3-0" }, { id: "REF1", name: "Refined", abbrev: "REF", record: "3-1-0" }],
  schedule: [
    // Genesis win this game despite the worse record.
    { id: "g1", year: "2025", month: "June", date: "06/13 | 7:00 PM", sport: "Basketball", video: "",
      team1: { id: "GEN1", scores: ["73"], recordAtTime: "1-3-0" }, team2: { id: "REF1", scores: ["60"], recordAtTime: "3-1-0" } },
    { id: "g2", year: "2026", month: "June", date: "06/05 | 7:00 PM", sport: "Volleyball", video: "",
      team1: { id: "GEN1", scores: [] }, team2: { id: "REF1", scores: [] } },
  ],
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
  expect(getDocs.mock.calls.map(([name]) => name).sort()).toEqual(["announcements", "players", "schedule", "teams"]);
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

test("the scorekeeper can open admin and type scores with commas", async () => {
  open("/admin", { uid: "x" });
  expect(await screen.findByText("Admin Panel")).toBeInTheDocument();
  fireEvent.click((await screen.findAllByTitle("Edit Schedule"))[0]);
  const input = await screen.findByDisplayValue("73");
  fireEvent.change(input, { target: { value: "73, " } });
  expect(input).toHaveValue("73, ");
  fireEvent.change(input, { target: { value: "73" } });
  expect(input).toHaveValue("73");
});

test("the scorekeeper can open a player's stats", async () => {
  open("/input-stats", { uid: "x" });
  fireEvent.click(await screen.findByText("First"));
  expect(await screen.findByText("Save Stats")).toBeInTheDocument();
});
