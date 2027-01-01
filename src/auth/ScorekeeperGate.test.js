import { fireEvent, render, screen } from "@testing-library/react";
import ScorekeeperGate from "./ScorekeeperGate";
import { logIn, useIsScorekeeper } from "./scorekeeper";

jest.mock("./scorekeeper", () => ({ logIn: jest.fn(), useIsScorekeeper: jest.fn() }));

const show = () => render(<ScorekeeperGate><p>Admin tools</p></ScorekeeperGate>);
const submit = (password) => {
  fireEvent.change(screen.getByLabelText("League password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Log in" }));
};

test("hides the tools from visitors and while checking", () => {
  useIsScorekeeper.mockReturnValue(undefined);
  const { unmount } = show();
  expect(screen.queryByText("Admin tools")).not.toBeInTheDocument();
  unmount();
  useIsScorekeeper.mockReturnValue(false);
  show();
  expect(screen.queryByText("Admin tools")).not.toBeInTheDocument();
});

test("shows the tools to the scorekeeper", () => {
  useIsScorekeeper.mockReturnValue(true);
  show();
  expect(screen.getByText("Admin tools")).toBeInTheDocument();
});

test("sends the password to Firebase and explains a wrong one", async () => {
  useIsScorekeeper.mockReturnValue(false);
  logIn.mockRejectedValue({ code: "auth/invalid-credential" });
  show();
  submit("nope");
  expect(await screen.findByRole("alert")).toHaveTextContent("That password isn't right.");
  expect(logIn).toHaveBeenCalledWith("nope");
});
