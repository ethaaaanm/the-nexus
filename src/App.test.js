import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getDocs } from "firebase/firestore";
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
  expect(await screen.findByLabelText("Season")).toHaveValue("2025");
  expect(screen.queryByText(/weren't kept/)).not.toBeInTheDocument();
  expect(screen.getByText("No stats recorded here yet.")).toBeInTheDocument(); // softball, in the test data
  expect(screen.queryByRole("button", { name: "See 2025 stats" })).not.toBeInTheDocument();
});

test("the menu only lists pages, and the footer links to the socials and legacy mode", () => {
  open("/about");
  const links = (name) => within(screen.getByRole("navigation", { name })).getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(links("Main")).toEqual(["/", "/players", "/stats", "/about"]);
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

test.each(["/admin", "/admin/players", "/input-stats"])("%s asks visitors for the password", (path) => {
  open(path);
  expect(screen.getByLabelText("League password")).toBeInTheDocument();
  expect(screen.queryByRole("navigation", { name: "Admin" })).not.toBeInTheDocument();
});

test("switching to 2026 shows combined teams, points and the attendance bonus", async () => {
  const { container } = open("/");
  fireEvent.change(await screen.findByLabelText("Season"), { target: { value: "2026" } });
  expect(await findRow("beat Pistis + Kletos")).toBeInTheDocument();
  expect(queryRow("beat Pistis + Kletos")).toHaveTextContent("Praxis + Eikonbeat Pistis + Kletos");
  expect(queryRow("beat Pistis + Kletos")).toHaveTextContent(/ · Playoffs$/);
  expect(queryRow("beat Refined")).toBeUndefined();
  const table = [...container.querySelectorAll(".standing")].map((row) => row.textContent);
  expect(table[0]).toContain("1-02 pts");
  expect(table.find((row) => row.includes("Pistis"))).toContain("0-11 pt");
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
  expect(queryRow("Mixed teams")).toHaveTextContent(/^Mixed teams5-5Softball · May 8 · Pre-season$/);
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

describe("players", () => {
  const people = [
    { id: "p1", playerName: "Zed Mover", teams: { 2025: "GEN1", 2026: "PRA" }, captain: { 2026: true }, Age: "20", Height: "6'0",
      seasonAverages: { 2025: { Basketball: { [PTS]: "99.0" } } }, Stats: { g1: { sport: "Basketball", [PTS]: 12 } } },
    { id: "p2", playerName: "Amy Early", teamID: "REF1", Age: "-", Height: "-", Stats: { g1: { sport: "Basketball", [PTS]: null } } },
  ];
  beforeEach(() => {
    const normal = getDocs.getMockImplementation();
    getDocs.mockImplementation(async (name) => (name === "players"
      ? { docs: people.map(({ id, ...fields }) => ({ id, data: () => fields })) } : normal(name)));
  });

  test("lists each team's players for the season, best team first", async () => {
    const { container } = open("/players");
    expect(await screen.findByRole("link", { name: "Zed Mover" })).toHaveAttribute("href", "/players/p1");
    const sections = () => [...container.querySelectorAll(".rosters section")].map((section) => section.textContent);
    expect(sections()).toEqual(["Genesis1st1-0Zed Mover", "Refined2nd0-1Amy Early"]);
    fireEvent.change(screen.getByLabelText("Season"), { target: { value: "2026" } });
    expect(sections()[0]).toBe("Praxis1st1-0Zed Mover (C)");
    expect(sections()).toContain("Kletos4th0-1No players yet.");
    expect(window.location.search).toBe("?season=2026");
  });

  test("lists everyone by name with their team each season", async () => {
    open("/players?view=everyone");
    await screen.findByRole("table");
    const rows = screen.getAllByRole("row").map((row) => row.textContent);
    expect(rows).toEqual(["Player20262025", "Amy Early–Refined", "Zed MoverPraxisGenesis"]);
    expect(screen.getByRole("img", { name: "Didn't play" })).toBeInTheDocument();
  });

  test("a profile shows their teams, and averages that match their games", async () => {
    const { container } = open("/players/p1");
    expect(await screen.findByRole("heading", { level: 1, name: "Zed Mover" })).toBeInTheDocument();
    expect(container.querySelector(".profile-facts")).toHaveTextContent("Praxis20 yrs6'0");
    expect([...container.querySelectorAll(".season-row")].map((row) => row.textContent)).toEqual(["2026Praxis (C)Champions1-0", "2025GenesisChampions1-0"]);
    expect(screen.getByRole("heading", { name: "2025 averages" })).toBeInTheDocument();
    expect(container.querySelector(".averages")).toHaveTextContent("Points12.0"); // not the out-of-date 99.0
    expect(screen.getByRole("row", { name: /^Jun 13 12/ })).toBeInTheDocument();
  });

  test("a profile leaves out what it doesn't know", async () => {
    const { container } = open("/players/p2");
    await screen.findByRole("heading", { level: 1, name: "Amy Early" });
    expect(container.querySelector(".profile-facts")).toHaveTextContent(/^Refined$/);
    expect(screen.queryByText(/averages/)).not.toBeInTheDocument();
  });

  test("an unknown player says so", async () => {
    open("/players/nobody");
    expect(await screen.findByRole("heading", { name: "Player not found" })).toBeInTheDocument();
  });
});

test("names on the stats page open profiles", async () => {
  open("/stats");
  fireEvent.click(screen.getByRole("button", { name: "Basketball" }));
  const links = await screen.findAllByRole("link", { name: "First" });
  expect(links).toHaveLength(3); // points leader, blocks leader, and the table
  links.forEach((link) => expect(link).toHaveAttribute("href", "/players/First"));
});
