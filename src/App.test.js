import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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

const queryRow = (text) => [...document.querySelectorAll(".game-row")].find((row) => row.textContent.includes(text));
const findRow = (text) => waitFor(() => { const row = queryRow(text); if (!row) throw new Error(`No game: ${text}`); return row; });

test("home names the real winner, even when they have the worse record", async () => {
  const { container } = open("/");
  expect(await findRow("beat Refined")).toBeInTheDocument();
  expect(queryRow("beat Refined")).toHaveTextContent(/^Genesisbeat Refined73-60Basketball · Jun 13$/);
  expect(queryRow("beat Refined").querySelectorAll(".team-logo")).toHaveLength(1); // only the winner
  expect(container.querySelectorAll(".game-row")).toHaveLength(1); // 2026 stays out
  expect(screen.getByRole("heading", { level: 1 })).toContainElement(screen.getByAltText("Welcome to The Nexus"));
  expect(screen.getByRole("link", { name: "Register for May 2026" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Congratulations to Genesis for winning the 2025 season of The Nexus" })).toBeInTheDocument();
  expect(screen.getByText("They finished with 1 point and a record of 1-0.")).toBeInTheDocument();
});

test("the hype video waits to be played", () => {
  const { container } = open("/");
  expect(screen.getByRole("button", { name: /Play the 2026 hype video/ })).toBeInTheDocument();
  const video = container.querySelector("video");
  expect(video).not.toHaveAttribute("autoplay");
  expect(video).toHaveAttribute("preload", "none");
});

test("home loads each list from the database once", async () => {
  getDocs.mockClear();
  open("/");
  await findRow("beat Refined");
  expect(getDocs.mock.calls.map(([name]) => name).sort()).toEqual(["announcements", "schedule", "seasons", "teams"]);
});

test("stats ranks players and switches games", async () => {
  const { container } = open("/stats");
  fireEvent.click(screen.getByRole("button", { name: "Basketball" }));
  await screen.findByRole("rowheader", { name: /Second/ });
  const names = [...container.querySelectorAll("tbody th")].map((cell) => cell.firstChild.textContent);
  expect(names).toEqual(["First", "Second"]);
  expect(screen.getByRole("option", { name: "2025 season average" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Games"), { target: { value: "g1" } });
  expect(screen.queryByRole("table")).not.toBeInTheDocument(); // nobody has stats for that game
});

test("stats opens on the latest season that has any", async () => {
  const normal = getDocs.getMockImplementation();
  const seasons = [{ id: "2025", teamIds: ["GEN1"], current: false }, { id: "2026", teamIds: ["PRA"], current: true }];
  getDocs.mockImplementation(async (name) => (name === "seasons"
    ? { docs: seasons.map(({ id, ...fields }) => ({ id, data: () => fields })) } : normal(name)));
  open("/stats");
  expect(await screen.findByText("Player stats weren't kept for 2026, so these are from 2025.")).toBeInTheDocument();
  expect(screen.getByLabelText("Season")).toHaveValue("2025");
  expect(screen.getByText("No stats recorded here yet.")).toBeInTheDocument(); // softball, in the test data
  expect(screen.queryByRole("button", { name: "See 2025 stats" })).not.toBeInTheDocument();
});

test("the menu only lists pages, and the footer links to the socials and legacy mode", () => {
  open("/about");
  const links = (name) => within(screen.getByRole("navigation", { name })).getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(links("Main")).toEqual(["/", "/stats", "/about"]);
  expect(links("Footer")).toEqual(["https://www.instagram.com/thenexusleague/", "https://www.youtube.com/@TheNexus-League", "mailto:contact.thenexusleague@gmail.com"]);
  expect(screen.getByRole("link", { name: "Legacy mode" })).toHaveAttribute("href", "/legacy/");
});

test("stats points to another season when none were kept", async () => {
  open("/stats");
  fireEvent.change(await screen.findByLabelText("Season"), { target: { value: "2026" } });
  fireEvent.click(await screen.findByRole("button", { name: "See 2025 stats" }));
  fireEvent.click(screen.getByRole("button", { name: "Basketball" }));
  expect(screen.getByRole("rowheader", { name: /First/ })).toBeInTheDocument();
});

test.each([["/about", "Creating a Christ-centered"], ["/submitted", "Message sent"], ["/nowhere", "Page not found"]])("%s loads", (path, title) => {
  open(path);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(title);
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
  expect(await findRow("beat Pistis + Kletos")).toBeInTheDocument();
  expect(queryRow("beat Pistis + Kletos")).toHaveTextContent("Praxis + Eikonbeat Pistis + Kletos");
  expect(queryRow("beat Pistis + Kletos")).toHaveTextContent("Bonus, 2 points");
  expect(queryRow("beat Refined")).toBeUndefined();
  const table = [...container.querySelectorAll(".standing")].map((row) => row.textContent);
  expect(table[0]).toContain("1-02 pts");
  expect(table.find((row) => row.includes("Pistis"))).toContain("0-11 pt");
  expect(screen.getByText(/Pistis earned 1 extra point/)).toBeInTheDocument();
});

test("shows swapped sports by name, and pre-season games without teams", async () => {
  const normal = getDocs.getMockImplementation();
  const base = { year: "2025", month: "May", sport: "Softball" };
  const extra = [
    { ...base, id: "k", date: "05/29", shownAs: "Kickball", team1: { id: "GEN1", scores: ["13"] }, team2: { id: "REF1", scores: ["12"] } },
    { ...base, id: "p", date: "05/08", phase: "Pre-season", points: 0, team1: { ids: [], scores: ["5"] }, team2: { ids: [], scores: ["5"] } },
  ];
  getDocs.mockImplementation(async (name) => {
    const { docs } = await normal(name);
    return { docs: name === "schedule" ? [...docs, ...extra.map(({ id, ...fields }) => ({ id, data: () => fields }))] : docs };
  });
  open("/");
  expect(await screen.findByText("Kickball · May 29")).toBeInTheDocument();
  expect(queryRow("Mixed teams")).toHaveTextContent(/^Mixed teams5-5Softball · May 8 · Pre-season, doesn't count$/);
});

test("works with 2025 alone if there is no seasons list yet", async () => {
  const normal = getDocs.getMockImplementation();
  getDocs.mockImplementation(async (name) => { if (name === "seasons") throw new Error("denied"); return normal(name); });
  const quiet = jest.spyOn(console, "error").mockImplementation(() => {});
  open("/");
  expect(await findRow("beat Refined")).toBeInTheDocument();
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
