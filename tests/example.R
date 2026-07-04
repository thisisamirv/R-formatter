#' @srrstats {G5.2, G5.2a, G5.2b} Error and tests for all input validation.
#' @srrstats {G5.8, G5.8a, G5.8b} Edge condition tests for invalid inputs.
test_that("Loess rejects invalid inputs", {
    # Invalid fraction
    expect_error(
        Loess(fraction = -0.1),
        "fraction must be between 0 and 1"
    )
    expect_error(
        Loess(fraction = 1.5),
        "fraction must be between 0 and 1"
    )
})
