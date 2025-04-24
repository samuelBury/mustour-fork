// Configuration FontAwesome
import { library } from "@fortawesome/fontawesome-svg-core";
import {
  faUserTie,
  faChildren,
  faBaby,
  faChild,
} from "@fortawesome/free-solid-svg-icons";

// Ajouter les icônes à la bibliothèque
library.add(faUserTie, faChildren, faBaby, faChild);

export const iconMapping = {
  "fa-solid fa-user-tie": faUserTie,
  "fa-solid fa-children": faChildren,
  "fa-solid fa-baby": faBaby,
  "fa-solid fa-child": faChild,
};
