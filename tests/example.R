# Test
test <- function(test = test) {
    validate_params <- function(
        fraction,
        iterations = NULL,
        window_capacity = NULL,
        min_points = NULL,
        chunk_size = NULL
    ) {
        validate_fraction(fraction)
        validate_iterations(iterations)
        validate_window_capacity(window_capacity)
        validate_min_points(min_points)
        validate_chunk_size(chunk_size)
    }
}
