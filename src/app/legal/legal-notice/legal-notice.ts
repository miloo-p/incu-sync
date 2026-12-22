import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Privacy policy: which data the site and its host process and which rights visitors have. */
@Component({
  selector: 'app-legal-notice',
  imports: [RouterLink],
  templateUrl: './legal-notice.html',
  styleUrl: '../legal.scss',
})
export class LegalNotice {}
