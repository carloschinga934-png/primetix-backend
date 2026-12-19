import {
  GET_PUBLIC_VENUES,
  GET_PUBLIC_VENUE_BY_SLUG,
  GET_PUBLIC_UPCOMING_EVENTS_BY_VENUE,
} from '../../database/queries/publicVenueQueries.js';

function slugifyLocation(
  value
) {
  return String(
    value ?? ''
  )
    .normalize('NFD')
    .replace(
      /[\u0300-\u036f]/g,
      ''
    )
    .toLowerCase()
    .trim()
    .replace(
      /[^a-z0-9]+/g,
      '-'
    )
    .replace(
      /^-+|-+$/g,
      ''
    );
}

function createPublicVenueNotFoundError() {
  const error =
    new Error(
      'Venue not found'
    );

  error.status =
    404;

  error.code =
    'VENUE_NOT_FOUND';

  return error;
}
export async function getPublicVenues() {
  const result =
    await GET_PUBLIC_VENUES();

  return result.recordset.map(
    (venue) => {
      const departmentSlug =
        slugifyLocation(
          venue.Department
        );

      const municipalitySlug =
        slugifyLocation(
          venue.Municipality
        );

      return {
        id:
          venue.Id,

        slug:
          venue.Slug,

        name:
          venue.Name,

        description:
          venue.Description ??
          null,

        location: {
          city:
            venue.City ??
            null,

          department:
            venue.Department ??
            null,

          municipality:
            venue.Municipality ??
            null,

          addressLine:
            venue.AddressLine ??
            null,

          countryCode:
            venue.CountryCode ??
            null,
        },

        publishedAt:
          venue.PublishedAt ??
          null,

        canonicalPath:
          `/venue/${departmentSlug}/${municipalitySlug}/${venue.Slug}`,
      };
    }
  );
}

export async function getPublicVenue({
  department,
  municipality,
  slug,
}) {
  const venueResult =
    await GET_PUBLIC_VENUE_BY_SLUG(
      slug
    );

  if (
    !venueResult.recordset.length
  ) {
    throw createPublicVenueNotFoundError();
  }

  const venue =
    venueResult.recordset[0];

  const venueDepartmentSlug =
    slugifyLocation(
      venue.Department
    );

  const venueMunicipalitySlug =
    slugifyLocation(
      venue.Municipality
    );

  const requestedDepartment =
    slugifyLocation(
      department
    );

  const requestedMunicipality =
    slugifyLocation(
      municipality
    );

  if (
    !venueDepartmentSlug ||
    !venueMunicipalitySlug ||
    venueDepartmentSlug !==
      requestedDepartment ||
    venueMunicipalitySlug !==
      requestedMunicipality
  ) {
    throw createPublicVenueNotFoundError();
  }

  const eventsResult =
    await GET_PUBLIC_UPCOMING_EVENTS_BY_VENUE(
      venue.Id
    );

  const upcomingEvents =
    eventsResult.recordset.map(
      (event) => ({
        id:
          event.Id,

        slug:
          event.Slug,

        name:
          event.Name,

        description:
          event.Description ??
          null,

        tagline:
          event.Tagline ??
          null,

        startsAt:
          event.StartsAt,

        endsAt:
          event.EndsAt ??
          null,

        city:
          event.City ??
          null,

        addressLine:
          event.AddressLine ??
          null,

        coverImageUrl:
          event.CoverImageUrl ??
          null,

        minPriceCents:
          event.MinPriceCents == null
            ? null
            : Number(
                event.MinPriceCents
              ),

        maxPriceCents:
          event.MaxPriceCents == null
            ? null
            : Number(
                event.MaxPriceCents
              ),

        category: {
          id:
            event.CategoryId ??
            null,

          code:
            event.CategoryCode ??
            null,

          name:
            event.CategoryName ??
            null,

          color:
            event.CategoryColor ??
            null,
        },

        currency: {
          code:
            event.CurrencyCode ??
            null,

          symbol:
            event.CurrencySymbol ??
            null,
        },

        status: {
          code:
            event.StatusCode,

          name:
            event.StatusName,
        },
      })
    );

  return {
    id:
      venue.Id,

    slug:
      venue.Slug,

    name:
      venue.Name,

    description:
      venue.Description ??
      null,

    location: {
      city:
        venue.City ??
        null,

      department:
        venue.Department ??
        null,

      municipality:
        venue.Municipality ??
        null,

      addressLine:
        venue.AddressLine ??
        null,

      countryCode:
        venue.CountryCode ??
        null,
    },

    publishedAt:
      venue.PublishedAt ??
      null,

    canonicalPath:
      `/venue/${venueDepartmentSlug}/${venueMunicipalitySlug}/${venue.Slug}`,

    upcomingEvents,
  };
}