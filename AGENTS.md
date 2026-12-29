# AGENT Instructions

* I wish to create a program which demonstrates the n-Queens problem with the option of Superqueens.
* The project will be deployed to GitHub pages and will be accessible via the `superqueens.org` domain
currently hosted by Cloudflare.

## Interface

* It should have a clean, modern, and responsive user interface.
* The interface should show a chess board and use chess font rendering.
* The dimension of the board (`d`, the number of rows and columns) should be adjustable by the user in the range [1..16] with the default value of 8.
* The interface should allow the user to select the type of queens (normal or Superqueens).
* It should find all solutions to the n-Queens problem and display its activities on the board (e.g. backtracking) as well as writing messages to a window explaining what it is doing.
* It should identify the total number of solutions and the number of unique solutions (i.e. the number of solutions that are not rotations or reflections of other solutions) and allow them to be viewed.
* In all cases, the initial number of queens (`n`) should equal `d`. In the event of Superqueens being selected then the `n` should be reduced until a solution is found (e.g. the maximum number of Superqueens for a 8x8 board is 6) 
