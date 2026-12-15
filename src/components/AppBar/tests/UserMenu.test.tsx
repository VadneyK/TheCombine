import { ThemeProvider } from "@mui/material/styles";
import "@testing-library/jest-dom";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import configureMockStore from "redux-mock-store";

import UserMenu, { UserMenuList } from "components/AppBar/UserMenu";
import { defaultState } from "rootRedux/types";
import { Path } from "types/path";
import theme from "types/theme";

jest.mock("backend/localStorage", () => ({
  getAvatar: jest.fn(),
  getCurrentUser: jest.fn(),
}));
jest.mock("components/Project/ProjectActions", () => ({}));
jest.mock("react-router", () => ({
  useNavigate: () => mockNavigate,
}));

const mockNavigate = jest.fn();

const mockStore = configureMockStore()(defaultState);

describe("UserMenu", () => {
  it("renders", async () => {
    await act(async () => {
      render(
        <ThemeProvider theme={theme}>
          <Provider store={mockStore}>
            <UserMenu currentTab={Path.Root} />
          </Provider>
        </ThemeProvider>
      );
    });
    expect(screen.queryAllByRole("button")).toHaveLength(1);
  });

  describe("keyboard", () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it("focuses the first item when opened with Enter", async () => {
      await renderUserMenuAndOpenWithEnter();
      expect(screen.getByRole("menu")).toBeInTheDocument();
      expect(menuItemFocusedId()).toEqual("user-menu-user");
    });

    it("focuses Site Settings first for admins", async () => {
      await renderUserMenuAndOpenWithEnter(true);
      expect(menuItemFocusedId()).toEqual("user-menu-admin");
    });

    it("moves through the items with the arrow keys", async () => {
      await renderUserMenuAndOpenWithEnter();
      await userEvent.keyboard("{ArrowDown}");
      expect(menuItemFocusedId()).toEqual("user-menu-guide");
      await userEvent.keyboard("{ArrowDown}");
      expect(menuItemFocusedId()).toEqual("user-menu-logout");
      // Skips the disabled version item and wraps to the top.
      await userEvent.keyboard("{ArrowDown}");
      expect(menuItemFocusedId()).toEqual("user-menu-user");
      await userEvent.keyboard("{ArrowUp}");
      expect(menuItemFocusedId()).toEqual("user-menu-logout");
    });

    it("selects the focused item with Enter", async () => {
      await renderUserMenuAndOpenWithEnter();
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      expect(mockNavigate).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith(Path.Login);
    });
  });
});

describe("UserMenuList", () => {
  it("has one more item for admins (Site Settings)", async () => {
    await renderMenuList();
    const normalMenuItems = screen.queryAllByRole("menuitem").length;
    cleanup();
    await renderMenuList(true);
    const adminMenuItems = screen.queryAllByRole("menuitem").length;
    expect(adminMenuItems).toBe(normalMenuItems + 1);
  });
});

async function renderUserMenuAndOpenWithEnter(isAdmin = false): Promise<void> {
  const store = configureMockStore()({
    ...defaultState,
    loginState: { ...defaultState.loginState, isAdmin },
  });
  await act(async () => {
    render(
      <ThemeProvider theme={theme}>
        <Provider store={store}>
          <UserMenu currentTab={Path.Root} />
        </Provider>
      </ThemeProvider>
    );
  });
  // Tab to the avatar button and open the menu with Enter.
  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
}

function menuItemFocusedId(): string | undefined {
  return document.activeElement?.id;
}

async function renderMenuList(isAdmin = false): Promise<void> {
  await act(async () => {
    render(
      <Provider store={mockStore}>
        <UserMenuList isAdmin={isAdmin} onSelect={jest.fn()} />
      </Provider>
    );
  });
}
