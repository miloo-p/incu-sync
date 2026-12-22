import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Imprint according to § 5 DDG: who runs IncuSync and how to reach them. */
@Component({
  selector: 'app-imprint',
  imports: [RouterLink],
  templateUrl: './imprint.html',
  styleUrl: '../legal.scss',
})
export class Imprint {}
