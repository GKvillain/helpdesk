import prisma from "../config/prisma.js";

export async function getAllTickets(req, res, next) {
  try {
    const tickets = await prisma.ticket.findMany();

    res.status(200).json({
      message: "Tickets retrieved successfully",
      data: tickets,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTicketById(req, res, next) {
  try {
    const { id } = req.params;

    const ticket = await prisma.ticket.findUnique({
      where: {
        id: Number(id),
      },
    });

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    res.status(200).json({
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

export async function createTicket(req, res, next) {
  try {
    const { title, description, priority } = req.body;

    const ticket = await prisma.ticket.create({
      data: {
        title,
        description,
        priority,
        creatorId: req.user.id,
      },
    });

    res.status(201).json({
      message: "Ticket created successfully",
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateTicket(req, res, next) {
  try {
    const { id } = req.params;
    const { title, description, priority, status } = req.body;

    const ticket = await prisma.ticket.update({
      where: {
        id: Number(id),
      },
      data: {
        title,
        description,
        priority,
        status,
      },
    });

    return res.status(200).json({
      message: "Ticket updated successfully",
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelTicket(req, res, next) {
  try {
    const ticketId = Number(req.params.id);

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        message: "Invalid ticket ID",
      });
    }

    const result = await prisma.ticket.updateMany({
      where: {
        id: ticketId,
        creatorId: req.user.id,
        status: "OPEN",
      },
      data: {
        status: "CANCELLED",
      },
    });

    if (result.count === 0) {
      return res.status(404).json({
        message: "Ticket not found or cannot be cancelled",
      });
    }

    return res.status(200).json({
      message: "Ticket cancelled successfully",
    });
  } catch (error) {
    next(error);
  }
}
