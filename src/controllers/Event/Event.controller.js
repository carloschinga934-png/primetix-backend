import * as eventService from '../../services/Event/Event.service.js';

/**
 * Creates a new event.
 */
export async function createEvent(req, res, next) {
  try {
    const event =
      await eventService.createEvent(req);

    return res.status(201).json({
      ok: true,
      data: event,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns events for the
 * administrative BackOffice.
 */
export async function listAdminEvents(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.listAdminEvents();

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns one administrative event
 * by id for editing.
 */
export async function getAdminEventById(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.getAdminEventById(
        req.params.eventId
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Updates an administrative event.
 *
 * Does not modify images,
 * localities, tiers or tier-locality
 * relationships.
 */
export async function updateAdminEvent(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.updateAdminEvent(
        req.params.eventId,
        req.body,
        req
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns the public event catalog.
 */
export async function listEvents(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.listEvents(
        req.query
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns base information
 * for a public event by slug.
 */
export async function getPublicEventBySlug(
  req,
  res,
  next
) {
  try {
    const { slug } =
      req.params;

    const result =
      await eventService.getPublicEventBySlug(
        slug
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns active public tiers
 * for an event by slug.
 */
export async function getPublicEventTiers(
  req,
  res,
  next
) {
  try {
    const { slug } =
      req.params;

    const result =
      await eventService.getPublicEventTiers(
        slug
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns all data required by
 * the public event map embed.
 */
export async function getEventEmbed(
  req,
  res,
  next
) {
  try {
    const { eventSlug } =
      req.params;

    const {
      nocache = false,
    } = req.query;

    const result =
      await eventService.getEventEmbed(
        eventSlug
      );

    if (
      nocache === true ||
      nocache === 'true'
    ) {
      res.set({
        'Cache-Control':
          'no-store',
      });
    } else {
      res.set({
        'Cache-Control':
          'public, max-age=30, s-maxage=60',
      });
    }

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns active gallery images
 * for a public event by slug.
 */
export async function getPublicEventImages(
  req,
  res,
  next
) {
  try {
    const { slug } =
      req.params;

    const result =
      await eventService.getPublicEventImages(
        slug
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns tiers for an
 * administrative event.
 */
export async function getAdminEventTiers(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.getAdminEventTiers(
        req.params.eventId
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns localities for an
 * administrative event venue.
 */
export async function getAdminEventLocalities(
  req,
  res,
  next
) {
  try {
    const eventId =
      req.params.eventId;

    const eventsResult =
      await eventService.listAdminEvents();

    const event =
      eventsResult.items.find(
        (item) =>
          item.id === eventId
      );

    if (!event) {
      const error =
        new Error(
          'Event not found'
        );

      error.status = 404;
      error.code = 'NOT_FOUND';

      throw error;
    }

    const result =
      await eventService.getAdminEventLocalities(
        event.venue.id
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns images for an
 * administrative event.
 */
export async function getAdminEventImages(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.getAdminEventImages(
        req.params.eventId
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/* =========================================================
 * REMOTE EVENT ADMINISTRATION
 * ======================================================= */

/**
 * Returns a single administrative event by ID.
 */
export async function getEvent(
  req,
  res,
  next
) {
  try {
    const event =
      await eventService.getEventById(
        req.params.id
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: event,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Replaces the complete state
 * of an event.
 */
export async function updateEvent(
  req,
  res,
  next
) {
  try {
    const event =
      await eventService.updateEvent({
        eventId:
          req.params.id,
        body:
          req.body,
        user:
          req.user,
      });

    return res
      .status(200)
      .json({
        ok: true,
        data: event,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Publishes an event.
 */
export async function publishEvent(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.publishEvent({
        eventId:
          req.params.id,
        user:
          req.user,
      });

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Creates a new tier for an event.
 */
export async function createTier(
  req,
  res,
  next
) {
  try {
    const tier =
      await eventService.createTier({
        eventId:
          req.params.eventId,
        body:
          req.body,
        user:
          req.user,
      });

    return res
      .status(201)
      .json({
        ok: true,
        data: tier,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Updates an existing tier.
 */
export async function updateTier(
  req,
  res,
  next
) {
  try {
    const tier =
      await eventService.updateTier({
        eventId:
          req.params.eventId,
        tierId:
          req.params.id,
        body:
          req.body,
        user:
          req.user,
      });

    return res
      .status(200)
      .json({
        ok: true,
        data: tier,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Deletes a tier.
 */
export async function deleteTier(
  req,
  res,
  next
) {
  try {
    await eventService.deleteTier({
      eventId:
        req.params.eventId,
      tierId:
        req.params.id,
      user:
        req.user,
    });

    return res.sendStatus(204);
  } catch (error) {
    return next(error);
  }
}

/* =========================================================
 * ADMIN EVENT IMAGES
 * ======================================================= */

/**
 * Creates an image for an
 * administrative event.
 */
export async function createAdminEventImage(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.createAdminEventImage(
        req.params.eventId,
        req.body
      );

    return res
      .status(201)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Updates an image for an
 * administrative event.
 */
export async function updateAdminEventImage(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.updateAdminEventImage(
        req.params.eventId,
        req.params.imageId,
        req.body
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Soft deletes an image for an
 * administrative event.
 */
export async function deleteAdminEventImage(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.deleteAdminEventImage(
        req.params.eventId,
        req.params.imageId
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/* =========================================================
 * ADMIN EVENT LOCALITIES
 * ======================================================= */

/**
 * Creates a locality for the venue
 * associated with an administrative event.
 */
export async function createAdminEventLocality(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.createAdminEventLocality(
        req.params.eventId,
        req.body
      );

    return res
      .status(201)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Updates a locality associated
 * with an administrative event.
 */
export async function updateAdminEventLocality(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.updateAdminEventLocality(
        req.params.eventId,
        req.params.localityId,
        req.body
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Soft deletes a locality associated
 * with an administrative event.
 */
export async function deleteAdminEventLocality(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.deleteAdminEventLocality(
        req.params.eventId,
        req.params.localityId
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/* =========================================================
 * ADMIN EVENT TIERS
 * ======================================================= */

/**
 * Creates a tier for an
 * administrative event.
 */
export async function createAdminEventTier(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.createAdminEventTier(
        req.params.eventId,
        req.body
      );

    return res
      .status(201)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Updates a tier associated
 * with an administrative event.
 */
export async function updateAdminEventTier(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.updateAdminEventTier(
        req.params.eventId,
        req.params.tierId,
        req.body
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Soft deletes / deactivates
 * a tier associated with an
 * administrative event.
 */
export async function deleteAdminEventTier(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.deleteAdminEventTier(
        req.params.eventId,
        req.params.tierId
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * Updates locality associations
 * for an administrative tier.
 */
export async function updateAdminTierLocalities(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.updateAdminTierLocalities(
        req.params.eventId,
        req.params.tierId,
        req.body
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/* =========================================================
 * ADMIN LOOKUPS
 * ======================================================= */

/**
 * Returns active currencies
 * for administrative forms.
 */
export async function listAdminCurrencies(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.listAdminCurrencies();

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns active promoters
 * for the administrative BackOffice.
 */
export async function getAdminPromoters(
  req,
  res,
  next
) {
  try {
    const result =
      await eventService.getAdminPromoters();

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}