import prisma from "../config/prisma.js";

import { generateTicketNumber } from "../utils/generateTicketNumber.js";
import { createActivityLog } from "../utils/activityLogger.js";

export async function createTicket(req, res, next) {
  try {
    const { title, description, categoryId, priority } = req.body;

    // Check category
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      return res.status(400).json({
        message: "Category not found",
      });
    }

    const ticketNumber = generateTicketNumber();

    const ticket = await prisma.$transaction(async (tx) => {
      const newTicket = await tx.ticket.create({
        data: {
          ticketNumber,
          title,
          description,
          categoryId,
          priority,
          creatorId: req.user.id,
        },
        include: {
          category: true,
        },
      });

      await createActivityLog(tx, {
        ticketId: newTicket.id,
        userId: req.user.id,
        action: "CREATED",
        details: {
          ticketNumber,
          message: "Ticket created",
        },
      });

      return newTicket;
    });

    return res.status(201).json({
      message: "Ticket created successfully",
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

export async function getTickets(req, res, next) {
  try {
    const {
      status,
      priority,
      categoryId,
      page = "1",
      limit = "10",
    } = req.query;

    const currentPage = Number(page);
    const pageSize = Number(limit);

    if (
      !Number.isInteger(currentPage) ||
      currentPage < 1 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 100
    ) {
      return res.status(400).json({
        message: "Invalid pagination parameters",
      });
    }

    const where = {
      ...(req.user.role === "EMPLOYEE" ? { creatorId: req.user.id } : {}),

      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
      ...(categoryId ? { categoryId: Number(categoryId) } : {}),
    };

    const [tickets, total] = await prisma.$transaction([
      prisma.ticket.findMany({
        where,
        include: {
          category: true,
          creator: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (currentPage - 1) * pageSize,
        take: pageSize,
      }),

      prisma.ticket.count({ where }),
    ]);

    return res.json({
      data: tickets,
      pagination: {
        page: currentPage,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getTicketById(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid ticket ID",
      });
    }

    const where = {
      id,
      ...(req.user.role === "EMPLOYEE" ? { creatorId: req.user.id } : {}),
    };

    const ticket = await prisma.ticket.findFirst({
      where,
      include: {
        category: true,

        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },

        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },

        comments: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                role: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },

        activityLogs: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    return res.json({
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateTicket(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid ticket ID",
      });
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    const isEmployee = req.user.role === "EMPLOYEE";
    const isAdmin = req.user.role === "ADMIN";

    if (!isEmployee && !isAdmin) {
      return res.status(403).json({
        message: "You cannot edit this ticket",
      });
    }

    if (isEmployee && ticket.creatorId !== req.user.id) {
      return res.status(403).json({
        message: "You cannot edit another user's ticket",
      });
    }

    if (isEmployee && ticket.status !== "OPEN") {
      return res.status(403).json({
        message: "Cannot edit a ticket that has started",
      });
    }

    const { title, description, categoryId, priority } = req.body;

    if (categoryId !== undefined) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId },
      });

      if (!category) {
        return res.status(400).json({
          message: "Category not found",
        });
      }
    }

    const where = isEmployee
      ? {
          id,
          creatorId: req.user.id,
          status: "OPEN",
        }
      : { id };

    const updatedTicket = await prisma.$transaction(async (tx) => {
      const result = await tx.ticket.updateMany({
        where,
        data: {
          ...(title !== undefined && { title }),
          ...(description !== undefined && { description }),
          ...(categoryId !== undefined && { categoryId }),
          ...(priority !== undefined && { priority }),
        },
      });

      if (result.count === 0) {
        return null;
      }

      const updated = await tx.ticket.findUnique({
        where: { id },
        include: { category: true },
      });

      await createActivityLog(tx, {
        ticketId: id,
        userId: req.user.id,
        action: "UPDATED",
        details: {
          message: "Ticket information updated",
        },
      });

      return updated;
    });

    if (!updatedTicket) {
      return res.status(409).json({
        message: "Ticket can no longer be updated",
      });
    }

    return res.json({
      message: "Ticket updated successfully",
      data: updatedTicket,
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelTicket(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid ticket ID",
      });
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    const isEmployee = req.user.role === "EMPLOYEE";
    const isAdmin = req.user.role === "ADMIN";

    if (!isEmployee && !isAdmin) {
      return res.status(403).json({
        message: "You cannot cancel this ticket",
      });
    }

    if (isEmployee && ticket.creatorId !== req.user.id) {
      return res.status(403).json({
        message: "You cannot cancel another user's ticket",
      });
    }

    if (ticket.status !== "OPEN") {
      return res.status(409).json({
        message: "Only OPEN tickets can be cancelled",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.ticket.updateMany({
        where: {
          id,
          status: "OPEN",
          ...(isEmployee ? { creatorId: req.user.id } : {}),
        },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date(),
        },
      });

      if (updated.count === 0) {
        return false;
      }

      await createActivityLog(tx, {
        ticketId: id,
        userId: req.user.id,
        action: "STATUS_CHANGED",
        details: {
          from: "OPEN",
          to: "CANCELLED",
          message: "Ticket cancelled",
        },
      });

      return true;
    });

    if (!result) {
      return res.status(409).json({
        message: "Ticket can no longer be cancelled",
      });
    }

    return res.json({
      message: "Ticket cancelled successfully",
    });
  } catch (error) {
    next(error);
  }
}

export async function updateTicketStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid ticket ID",
      });
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    const transitions = {
      OPEN: ["IN_PROGRESS"],
      IN_PROGRESS: ["RESOLVED"],
      RESOLVED: ["CLOSED"],
      CLOSED: [],
      CANCELLED: [],
    };

    if (!transitions[ticket.status]?.includes(status)) {
      return res.status(400).json({
        message: "Invalid status transition",
      });
    }

    const updatedTicket = await prisma.$transaction(async (tx) => {
      const result = await tx.ticket.updateMany({
        where: {
          id,
          status: ticket.status,
        },
        data: {
          status,
          ...(status === "RESOLVED" && {
            resolvedAt: new Date(),
          }),
          ...(status === "CLOSED" && {
            closedAt: new Date(),
          }),
        },
      });

      if (result.count === 0) {
        return null;
      }

      const updated = await tx.ticket.findUnique({
        where: { id },
      });

      await createActivityLog(tx, {
        ticketId: id,
        userId: req.user.id,
        action: "STATUS_CHANGED",
        details: {
          from: ticket.status,
          to: status,
        },
      });

      return updated;
    });

    if (!updatedTicket) {
      return res.status(409).json({
        message: "Ticket status has changed. Please retry.",
      });
    }

    return res.json({
      message: "Ticket status updated successfully",
      data: updatedTicket,
    });
  } catch (error) {
    next(error);
  }
}

export async function assignTicket(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { assigneeId } = req.body;

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid ticket ID",
      });
    }

    const assignee = await prisma.user.findFirst({
      where: {
        id: assigneeId,
        role: "IT_SUPPORT",
        isActive: true,
      },
    });

    if (!assignee) {
      return res.status(400).json({
        message: "Invalid IT Support user",
      });
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    if (["CLOSED", "CANCELLED"].includes(ticket.status)) {
      return res.status(409).json({
        message: "Cannot assign a closed or cancelled ticket",
      });
    }

    const updatedTicket = await prisma.$transaction(async (tx) => {
      const updated = await tx.ticket.update({
        where: { id },
        data: { assigneeId },
        include: {
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      await createActivityLog(tx, {
        ticketId: id,
        userId: req.user.id,
        action: "ASSIGNED",
        details: {
          previousAssigneeId: ticket.assigneeId,
          newAssigneeId: assigneeId,
        },
      });

      return updated;
    });

    return res.json({
      message: "Ticket assigned successfully",
      data: updatedTicket,
    });
  } catch (error) {
    next(error);
  }
}

import prisma from "../config/prisma.js";

export async function getCategories(req, res, next) {
  try {
    const categories = await prisma.category.findMany({
      orderBy: {
        name: "asc",
      },
    });

    return res.json({
      data: categories,
    });
  } catch (error) {
    next(error);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { name } = req.body;

    const category = await prisma.category.create({
      data: { name },
    });

    return res.status(201).json({
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
}
