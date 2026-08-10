import { useEffect, useMemo, useState } from "react";

import {
  getTickets,
  getUsers,
  createTicket,
  updateTicket
} from "./api";

import "./index.css";

const STATUS = [
  "OPEN",
  "IN_PROGRESS",
  "IN_REVIEW",
  "COMPLETED",
  "BLOCKED"
];

const PRIORITIES = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT"
];

function App() {
  const [tickets, setTickets] = useState([]);
  const [users, setUsers] = useState([]);

  const [showCreate, setShowCreate] =
    useState(false);

  const [selectedTicket, setSelectedTicket] =
    useState(null);

  const [search, setSearch] = useState("");

  const [filterStatus, setFilterStatus] =
    useState("ALL");

  const [filterDeveloper, setFilterDeveloper] =
    useState("ALL");

  const [activePage, setActivePage] =
    useState("dashboard");

  const [form, setForm] = useState({
    title: "",
    description: "",
    assignedTo: "",
    priority: "MEDIUM",
    dueDate: ""
  });

  const loadData = async () => {
    try {
      const [ticketResponse, userResponse] =
        await Promise.all([
          getTickets(),
          getUsers()
        ]);

      setTickets(ticketResponse.data);
      setUsers(userResponse.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const developers = users.filter(
    (user) => user.role === "DEVELOPER"
  );

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const matchesSearch =
        ticket.title
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        ticket.description
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesStatus =
        filterStatus === "ALL" ||
        ticket.status === filterStatus;

      const matchesDeveloper =
        filterDeveloper === "ALL" ||
        ticket.assignedTo?._id === filterDeveloper;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesDeveloper
      );
    });
  }, [
    tickets,
    search,
    filterStatus,
    filterDeveloper
  ]);

  const stats = {
    total: tickets.length,

    open: tickets.filter(
      (t) => t.status === "OPEN"
    ).length,

    progress: tickets.filter(
      (t) => t.status === "IN_PROGRESS"
    ).length,

    completed: tickets.filter(
      (t) => t.status === "COMPLETED"
    ).length,

    blocked: tickets.filter(
      (t) => t.status === "BLOCKED"
    ).length
  };

  const handleCreate = async (e) => {
    e.preventDefault();

    try {
      await createTicket({
        ...form,

        // temporary team leader
        createdBy: users.find(
          (u) => u.role === "TEAM_LEADER"
        )?._id
      });

      setForm({
        title: "",
        description: "",
        assignedTo: "",
        priority: "MEDIUM",
        dueDate: ""
      });

      setShowCreate(false);

      await loadData();
    } catch (error) {
      console.error(error);
    }
  };

  const changeStatus = async (
    ticket,
    status
  ) => {
    try {
      await updateTicket(ticket._id, {
        status
      });

      await loadData();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <div className="logoIcon">T</div>

          <div>
            <h2>TaskFlow</h2>
            <span>Team Management</span>
          </div>
        </div>

        <nav>
          <button
            className={
              activePage === "dashboard"
                ? "navItem active"
                : "navItem"
            }
            onClick={() =>
              setActivePage("dashboard")
            }
          >
            Dashboard
          </button>

          <button
            className={
              activePage === "tickets"
                ? "navItem active"
                : "navItem"
            }
            onClick={() =>
              setActivePage("tickets")
            }
          >
            Tickets
          </button>

          <button
            className={
              activePage === "developers"
                ? "navItem active"
                : "navItem"
            }
            onClick={() =>
              setActivePage("developers")
            }
          >
            Developers
          </button>
        </nav>

        <button
          className="createButton"
          onClick={() => setShowCreate(true)}
        >
          + Create Ticket
        </button>

        <div className="userBox">
          <div className="avatar">TL</div>

          <div>
            <strong>Team Leader</strong>
            <span>Administrator</span>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="header">
          <div>
            <h1>
              {activePage === "dashboard"
                ? "Dashboard"
                : activePage === "tickets"
                ? "Tickets"
                : "Developers"}
            </h1>

            <p>
              Manage your team's work and tasks.
            </p>
          </div>

          <button
            className="primaryButton"
            onClick={() => setShowCreate(true)}
          >
            + New Ticket
          </button>
        </header>

        {activePage === "dashboard" && (
          <>
            <section className="stats">
              <Stat
                title="Total Tickets"
                value={stats.total}
              />

              <Stat
                title="Open"
                value={stats.open}
              />

              <Stat
                title="In Progress"
                value={stats.progress}
              />

              <Stat
                title="Completed"
                value={stats.completed}
              />

              <Stat
                title="Blocked"
                value={stats.blocked}
              />
            </section>

            <section className="board">
              {STATUS.map((status) => {
                const columnTickets =
                  filteredTickets.filter(
                    (ticket) =>
                      ticket.status === status
                  );

                return (
                  <div
                    className="column"
                    key={status}
                  >
                    <div className="columnHeader">
                      <h3>
                        {formatStatus(status)}
                      </h3>

                      <span>
                        {columnTickets.length}
                      </span>
                    </div>

                    {columnTickets.map(
                      (ticket) => (
                        <TicketCard
                          key={ticket._id}
                          ticket={ticket}
                          onClick={() =>
                            setSelectedTicket(
                              ticket
                            )
                          }
                        />
                      )
                    )}
                  </div>
                );
              })}
            </section>
          </>
        )}

        {activePage === "tickets" && (
          <section>
            <div className="filters">
              <input
                placeholder="Search tickets..."
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
              />

              <select
                value={filterStatus}
                onChange={(e) =>
                  setFilterStatus(e.target.value)
                }
              >
                <option value="ALL">
                  All Statuses
                </option>

                {STATUS.map((status) => (
                  <option
                    key={status}
                    value={status}
                  >
                    {formatStatus(status)}
                  </option>
                ))}
              </select>

              <select
                value={filterDeveloper}
                onChange={(e) =>
                  setFilterDeveloper(
                    e.target.value
                  )
                }
              >
                <option value="ALL">
                  All Developers
                </option>

                {developers.map((dev) => (
                  <option
                    key={dev._id}
                    value={dev._id}
                  >
                    {dev.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="ticketList">
              {filteredTickets.map(
                (ticket) => (
                  <TicketRow
                    key={ticket._id}
                    ticket={ticket}
                    onClick={() =>
                      setSelectedTicket(ticket)
                    }
                  />
                )
              )}
            </div>
          </section>
        )}

        {activePage === "developers" && (
          <section className="developerGrid">
            {developers.map((developer) => {
              const developerTickets =
                tickets.filter(
                  (ticket) =>
                    ticket.assignedTo?._id ===
                    developer._id
                );

              return (
                <div
                  className="developerCard"
                  key={developer._id}
                >
                  <div className="developerAvatar">
                    {developer.name
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>

                  <h3>{developer.name}</h3>

                  <p>{developer.email}</p>

                  <div className="developerStats">
                    <div>
                      <strong>
                        {developerTickets.length}
                      </strong>

                      <span>Tickets</span>
                    </div>

                    <div>
                      <strong>
                        {
                          developerTickets.filter(
                            (t) =>
                              t.status ===
                              "COMPLETED"
                          ).length
                        }
                      </strong>

                      <span>Completed</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>

      {showCreate && (
        <div
          className="modalOverlay"
          onClick={() =>
            setShowCreate(false)
          }
        >
          <div
            className="modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >
            <div className="modalHeader">
              <div>
                <h2>Create Ticket</h2>
                <p>
                  Assign a new task to a developer.
                </p>
              </div>

              <button
                className="closeButton"
                onClick={() =>
                  setShowCreate(false)
                }
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreate}>
              <label>Title</label>

              <input
                required
                value={form.title}
                onChange={(e) =>
                  setForm({
                    ...form,
                    title: e.target.value
                  })
                }
                placeholder="Fix login authentication"
              />

              <label>Description</label>

              <textarea
                required
                value={form.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    description:
                      e.target.value
                  })
                }
                placeholder="Describe the task..."
              />

              <div className="formGrid">
                <div>
                  <label>Assign To</label>

                  <select
                    required
                    value={form.assignedTo}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        assignedTo:
                          e.target.value
                      })
                    }
                  >
                    <option value="">
                      Select developer
                    </option>

                    {developers.map((dev) => (
                      <option
                        key={dev._id}
                        value={dev._id}
                      >
                        {dev.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Priority</label>

                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        priority:
                          e.target.value
                      })
                    }
                  >
                    {PRIORITIES.map(
                      (priority) => (
                        <option
                          key={priority}
                          value={priority}
                        >
                          {priority}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <label>Due Date</label>

              <input
                type="date"
                value={form.dueDate}
                onChange={(e) =>
                  setForm({
                    ...form,
                    dueDate: e.target.value
                  })
                }
              />

              <button
                className="submitButton"
                type="submit"
              >
                Create Ticket
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedTicket && (
        <TicketDetails
          ticket={selectedTicket}
          developers={developers}
          onClose={() =>
            setSelectedTicket(null)
          }
          onStatusChange={changeStatus}
        />
      )}
    </div>
  );
}

function Stat({ title, value }) {
  return (
    <div className="statCard">
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  );
}

function TicketCard({ ticket, onClick }) {
  return (
    <div
      className="ticketCard"
      onClick={onClick}
    >
      <div className="ticketTop">
        <span
          className={`priority ${ticket.priority.toLowerCase()}`}
        >
          {ticket.priority}
        </span>

        <span className="ticketId">
          #{ticket._id.slice(-5)}
        </span>
      </div>

      <h4>{ticket.title}</h4>

      <p>{ticket.description}</p>

      <div className="ticketBottom">
        <div className="smallAvatar">
          {ticket.assignedTo?.name
            ?.slice(0, 2)
            .toUpperCase()}
        </div>

        <span>
          {ticket.assignedTo?.name}
        </span>
      </div>
    </div>
  );
}

function TicketRow({ ticket, onClick }) {
  return (
    <div
      className="ticketRow"
      onClick={onClick}
    >
      <div>
        <strong>{ticket.title}</strong>

        <p>
          #{ticket._id.slice(-5)} ·{" "}
          {ticket.assignedTo?.name}
        </p>
      </div>

      <span
        className={`status ${ticket.status.toLowerCase()}`}
      >
        {formatStatus(ticket.status)}
      </span>

      <span
        className={`priority ${ticket.priority.toLowerCase()}`}
      >
        {ticket.priority}
      </span>
    </div>
  );
}

function TicketDetails({
  ticket,
  developers,
  onClose,
  onStatusChange
}) {
  return (
    <div
      className="modalOverlay"
      onClick={onClose}
    >
      <div
        className="detailsModal"
        onClick={(e) =>
          e.stopPropagation()
        }
      >
        <div className="modalHeader">
          <div>
            <span className="ticketId">
              #{ticket._id.slice(-5)}
            </span>

            <h2>{ticket.title}</h2>
          </div>

          <button
            className="closeButton"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="detailContent">
          <p className="description">
            {ticket.description}
          </p>

          <div className="detailGrid">
            <div>
              <span>Assigned To</span>

              <strong>
                {ticket.assignedTo?.name}
              </strong>
            </div>

            <div>
              <span>Priority</span>

              <strong>
                {ticket.priority}
              </strong>
            </div>

            <div>
              <span>Due Date</span>

              <strong>
                {ticket.dueDate
                  ? new Date(
                      ticket.dueDate
                    ).toLocaleDateString()
                  : "No due date"}
              </strong>
            </div>
          </div>

          <div className="statusSection">
            <span>Status</span>

            <div className="statusButtons">
              {[
                "OPEN",
                "IN_PROGRESS",
                "IN_REVIEW",
                "COMPLETED",
                "BLOCKED"
              ].map((status) => (
                <button
                  key={status}
                  className={
                    ticket.status === status
                      ? "statusButton selected"
                      : "statusButton"
                  }
                  onClick={() =>
                    onStatusChange(
                      ticket,
                      status
                    )
                  }
                >
                  {formatStatus(status)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatStatus(status) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) =>
      char.toUpperCase()
    );
}

export default App;