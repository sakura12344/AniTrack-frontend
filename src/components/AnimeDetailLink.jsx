import { Link, useLocation } from "react-router-dom"

function AnimeDetailLink({
  animeId,
  recommendationDatabaseId,
  state,
  ...linkProps
}) {
  const location = useLocation()
  const navigationState = {
    ...state,
    backgroundLocation: location,
    ...(recommendationDatabaseId
      ? { recommendationDatabaseId }
      : {}),
  }

  return (
    <Link
      {...linkProps}
      to={`/app/anime/${animeId}`}
      state={navigationState}
    />
  )
}

export default AnimeDetailLink
