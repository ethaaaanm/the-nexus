import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { addDoc, getDocs, setDoc, updateDoc, writeBatch } from "firebase/firestore";
import App from "../App";
import { joinDate, splitDate } from "./GameForm";

// Never touch the real database from a test.
jest.mock("../firebaseConfig", () => ({ app: {}, db: {} }));
jest.mock("firebase/firestore", () => ({
  collection: (_db, name) => name,
  doc: (...path) => (path.length === 1 ? { id: "newTeam" } : `${path[1]}/${path[2]}`),
  deleteField: () => "DELETED",
  getDocs: jest.fn(), addDoc: jest.fn(), setDoc: jest.fn(), updateDoc: jest.fn(), deleteDoc: jest.fn(), writeBatch: jest.fn(),
}));
jest.mock("firebase/auth", () => ({
  getAuth: () => ({}),
  onAuthStateChanged: (_auth, callback) => { callback({ uid: "x" }); return () => {}; },
  signInWithEmailAndPassword: jest.fn(), signOut: jest.fn(),
}));

const PTS = "Points (PTS)";
const team = (name) => ({ id: name.slice(0, 3).toUpperCase(), name, abbrev: name.slice(0, 3).toUpperCase() });
const player = (playerName, teamId, Stats = {}) => ({ id: playerName, playerName, Age: "20", Height: "6'0", teams: { 2026: teamId }, Stats });
const data = {
  teams: ["Praxis", "Eikon", "Pistis", "Kletos"].map(team),
  seasons: [{ id: "2026", teamIds: ["PRA", "EIK", "PIS", "KLE"], current: true, attendance: { PIS: 5 } }],
  schedule: [
    { id: "hoops", year: "2026", month: "June", date: "06/19 | 7:00 PM", sport: "Basketball", phase: "Regular season", points: 1,
      team1: { ids: ["PRA", "EIK"], scores: ["73"] }, team2: { ids: ["PIS", "KLE"], scores: ["60"] } },
    { id: "late", year: "2026", month: "July", date: "07/03 | 7:00 PM", sport: "Volleyball", phase: "Regular season", points: 1,
      team1: { ids: ["PRA", "EIK"], scores: [] }, team2: { ids: ["PIS", "KLE"], scores: [] } },
  ],
  announcements: [{ id: "n1", title: "Old news", content: "Hello", date: "6/7/2025" }],
  players: [player("Ana", "PRA", { hoops: { sport: "Basketball", [PTS]: 10 } }), player("Ben", "PIS"), player("Cy", "")],
};

let batch;
beforeEach(() => {
  jest.clearAllMocks();
  window.confirm = jest.fn(() => true);
  batch = { set: jest.fn(), update: jest.fn(), delete: jest.fn(), commit: jest.fn(async () => {}) };
  writeBatch.mockReturnValue(batch);
  getDocs.mockImplementation(async (name) => ({ docs: data[name].map(({ id, ...fields }) => ({ id, data: () => fields })) }));
});

const open = (tab) => { window.history.pushState({}, "", `/admin/${tab}`); return render(<App />); };
const button = (name) => screen.getByRole("button", { name });
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const openRow = async (name) => fireEvent.click(await screen.findByRole("button", { name }));

test("games without a result come first, and a row opens in place", async () => {
  open("");
  await screen.findByRole("heading", { name: "Needs a result 1" });
  expect(window.location.pathname).toBe("/admin/games");
  expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual(["Needs a result 1", "Finished 1"]);
  await openRow(/Jul 3/);
  const row = button(/Jul 3/).closest(".edit-row");
  expect(within(row).getByLabelText("Side 1, set 1")).toBeInTheDocument();
});

test("a practice game that is over doesn't ask for a result", async () => {
  const practice = { id: "p", year: "2026", month: "May", date: "05/15", sport: "Basketball", phase: "Pre-season", points: 0, team1: { ids: [], scores: [] }, team2: { ids: [], scores: [] } };
  data.schedule.push(practice);
  open("games");
  expect(await screen.findByRole("heading", { name: "Finished 2" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Needs a result 1" })).toBeInTheDocument();
  data.schedule.pop();
});

test("adds volleyball set scores", async () => {
  open("games");
  await openRow(/Jul 3/);
  ["25", "20", "25"].forEach((score, index) => type(`Side 1, set ${index + 1}`, score));
  ["19", "25"].forEach((score, index) => type(`Side 2, set ${index + 1}`, score));
  fireEvent.click(button("Save game"));
  expect(screen.getByRole("alert")).toHaveTextContent("Both sides need a score.");
  type("Side 2, set 3", "15");
  expect(screen.getByText("Winner: Praxis + Eikon")).toBeInTheDocument();
  fireEvent.click(button("Save game"));
  expect(await screen.findByText("Game saved.")).toBeInTheDocument();
  expect(updateDoc).toHaveBeenCalledWith("schedule/late", expect.objectContaining({
    date: "07/03 | 7:00 PM", year: "2026", month: "July", winner: null,
    team1: { ids: ["PRA", "EIK"], scores: ["25", "20", "25"] }, team2: { ids: ["PIS", "KLE"], scores: ["19", "25", "15"] },
  }));
});

test("adds a game, and fills in the other side", async () => {
  open("games");
  fireEvent.click(await screen.findByRole("button", { name: "Add game" }));
  const form = document.querySelector(".new-item form");
  const submit = () => fireEvent.submit(form);
  submit();
  expect(screen.getByRole("alert")).toHaveTextContent("Choose a sport.");
  fireEvent.change(within(form).getByLabelText("Sport"), { target: { value: "Softball" } });
  type("Date", "2026-08-21");
  type("Time", "18:30");
  const side = within(screen.getByRole("group", { name: "Side 1" }));
  fireEvent.click(side.getByRole("button", { name: "Praxis" }));
  submit();
  expect(screen.getByRole("alert")).toHaveTextContent("Choose a team for each side.");
  fireEvent.click(side.getByRole("button", { name: "Eikon" }));
  expect(screen.getByRole("option", { name: "Playoffs" })).toHaveValue("Bonus");
  type("Part of the season", "Bonus");
  type(/^Winner/, "0");
  submit();
  expect(await screen.findByText("Game added.")).toBeInTheDocument();
  expect(addDoc).toHaveBeenCalledWith("schedule", expect.objectContaining({
    year: "2026", month: "August", date: "08/21 | 6:30 PM", phase: "Bonus", points: 2, winner: 0,
    team1: { ids: ["PRA", "EIK"], scores: [] }, team2: { ids: ["PIS", "KLE"], scores: [] },
  }));
});

test("a game in a year without a season is refused", async () => {
  open("games");
  await openRow(/Jul 3/);
  type("Date", "2027-07-03");
  fireEvent.click(button("Save game"));
  expect(screen.getByRole("alert")).toHaveTextContent("There isn't a 2027 season yet.");
  expect(updateDoc).not.toHaveBeenCalled();
});

test("enters a whole game's stats at once, saving only who changed", async () => {
  open("games");
  await openRow(/Jun 19/);
  fireEvent.click(button("Player stats"));
  expect(screen.getByLabelText("Ana, Points")).toHaveValue("10");
  expect(screen.queryByLabelText("Cy, Points")).not.toBeInTheDocument();
  type("Add someone who filled in", "Cy");
  type("Cy, Points", "4");
  type("Ben, Points", "0");
  fireEvent.click(button("Save stats"));
  expect(await screen.findByText("Stats saved.")).toBeInTheDocument();
  expect(batch.update).toHaveBeenCalledTimes(2);
  expect(batch.update).toHaveBeenCalledWith("players/Ben", {
    "Stats.hoops": { sport: "Basketball", [PTS]: 0 },
    seasonAverages: { 2026: { Basketball: { "Games Played (GP)": 1, [PTS]: "0.0" } } },
  });
});

test("deleting a game also takes its stats out of the averages", async () => {
  open("games");
  await openRow(/Jun 19/);
  fireEvent.click(button("Delete game"));
  await waitFor(() => expect(batch.commit).toHaveBeenCalled());
  expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining("also deletes the stats of 1 player"));
  expect(batch.delete).toHaveBeenCalledWith("schedule/hoops");
  expect(batch.update).toHaveBeenCalledWith("players/Ana", { "Stats.hoops": "DELETED", seasonAverages: {} });
});

test("asks before losing changes", async () => {
  open("games");
  await openRow(/Jul 3/);
  type("Side 1, set 1", "25");
  window.confirm.mockReturnValue(false);
  fireEvent.click(within(screen.getByRole("navigation", { name: "Admin" })).getByRole("link", { name: "Players" }));
  fireEvent.click(button(/Jun 19/));
  expect(window.confirm).toHaveBeenCalledTimes(2);
  expect(screen.getByLabelText("Side 1, set 1")).toHaveValue("25");
});

test("a failed save says so and keeps what was typed", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  updateDoc.mockRejectedValueOnce(new Error("offline"));
  open("games");
  await openRow(/Jul 3/);
  type(/^Winner/, "1");
  fireEvent.click(button("Save game"));
  expect(await screen.findByText(/That wasn't saved/)).toBeInTheDocument();
  expect(screen.getByLabelText(/^Winner/)).toHaveValue("1");
  console.error.mockRestore();
});

test("finds, edits and adds players", async () => {
  open("players");
  await openRow(/Ana/);
  type("2026 team", "KLE");
  fireEvent.click(screen.getByLabelText("2026 captain"));
  fireEvent.click(button("Save player"));
  await screen.findByText("Player saved.");
  expect(updateDoc).toHaveBeenCalledWith("players/Ana", { playerName: "Ana", Age: "20", Height: "6'0", teams: { 2026: "KLE" }, captain: { 2026: true } });
  type("Search", "be");
  expect(screen.queryByText("Ana")).not.toBeInTheDocument();
  fireEvent.click(button("Add player"));
  type("Name", "Dee");
  fireEvent.submit(screen.getByLabelText("Name").closest("form"));
  await screen.findByText("Player added.");
  expect(setDoc).toHaveBeenCalledWith(expect.stringMatching(/^players\/player_/), expect.objectContaining({ playerName: "Dee", teams: { 2026: "" } }));
});

test("edits news without changing its date", async () => {
  open("news");
  await openRow(/Old news/);
  type("Text", "Hello again");
  fireEvent.click(button("Save post"));
  await screen.findByText("Post saved.");
  expect(updateDoc).toHaveBeenCalledWith("announcements/n1", { title: "Old news", content: "Hello again", date: "2025-06-07" });
});

test("starts the next season with a new team", async () => {
  open("seasons");
  fireEvent.click(await screen.findByRole("button", { name: "Start 2027" }));
  fireEvent.click(button("Take Kletos out of 2027"));
  type("Add a team", "new");
  const line = within(screen.getByRole("group", { name: "New team" }));
  fireEvent.change(line.getByLabelText("Name"), { target: { value: "Agape" } });
  fireEvent.change(screen.getAllByLabelText("Short name")[3], { target: { value: "aga" } });
  fireEvent.click(screen.getByLabelText("Show this season first on the site"));
  fireEvent.click(button("Start 2027 season"));
  await screen.findByText("2027 season saved.");
  expect(batch.set.mock.calls).toEqual([
    [expect.anything(), { name: "Agape", abbrev: "AGA" }, { merge: true }],
    ["seasons/2027", { year: 2027, teamIds: ["PRA", "EIK", "PIS", "newTeam"], current: true, attendance: {} }],
    ["seasons/2026", { current: false }, { merge: true }],
  ]);
});

test("dates survive being edited", () => {
  ["06/13 | 7:00 PM", "08/21 | 12:30 PM", "05/08"].forEach((date) => {
    const { day, time } = splitDate({ date, year: "2026" });
    expect(joinDate(day, time)).toBe(date);
  });
});
