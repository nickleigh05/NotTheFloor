// Extra rounds: a different kind of question for a category that already exists.
// This is why Disney can show a photo, then emojis, then a song title.
//
// category = the id from pictureCategories.ts or textCategories.ts
// items    = the same one-line format as in those two files. Photo rounds need `npm run images` afterwards.

import { textCategories } from "./textCategories.ts";
import { parseTextLine } from "./parse.ts";
import type { QuestionKind } from "../../shared/protocol.ts";

export type ExtraRound = {
    category: string;
    prompt: string;
    kind: QuestionKind;
    lastNameCounts?: boolean;   // only for photos, true = "Hanks" is accepted for "Tom Hanks"
    items: string[];
};

// Turns the questions of a category around: "France => Paris" becomes "Paris => France".
// otherNames adds more accepted answers: { "United States": "USA | America" }
function turnAround(categoryId: string, otherNames: Record<string, string> = {}, skip: string[] = []): string[] {

    // two teams are called Giants, so one clue can have several answers
    const answers = new Map<string, string[]>();
    for (const line of textCategories.find((category) => category.id === categoryId)!.items) {
        const parsed = parseTextLine(line);
        const answer = parsed.clue.replace(/ \(.*\)$|, .*$/, "");      // "Dallas (NFL)" -> "Dallas"
        if (skip.includes(answer)) continue;
        const clue = parsed.answers[0];
        const list = answers.get(clue) ?? [];
        if (!list.includes(answer)) list.push(answer);
        if (otherNames[answer]) list.push(otherNames[answer]);
        answers.set(clue, list);
    }
    return Array.from(answers).map(([clue, list]) => clue + " => " + list.join(" | "));
}

// Sums are easy to make, so nobody has to write them down
function makeSums(): string[] {

    const items: string[] = [];
    for (let a = 3; a <= 12; a++) {
        for (let b = a; b <= 12; b++) {
            items.push(b + " × " + a + " => " + a * b);
            if (a !== b) items.push(a * b + " ÷ " + a + " => " + b);
        }
    }
    for (let a = 13; a <= 69; a += 4) {
        for (let b = 8; b <= 29; b += 7) {
            items.push(a + " + " + b + " => " + (a + b));
            items.push((a + b) + " − " + b + " => " + a);
        }
    }
    for (let a = 12; a <= 48; a += 3) {
        items.push("Double " + a + " => " + a * 2);
        items.push("Half of " + a * 2 + " => " + a);
        items.push("10% of " + a * 10 + " => " + a);
    }
    return items;
}

export const extraRounds: ExtraRound[] = [

    // ======================================= Disney =======================================
    {
        category: "disney", prompt: "Which Disney or Pixar character is one of these?", kind: "picture",
        items: [
            "Nemo | Marlin | Finding Nemo @ Amphiprioninae", "Dory @ Paracanthurus", "Pumbaa @ Common warthog", "Timon @ Meerkat", "Sven @ Reindeer", "Crush | Squirt @ Green sea turtle", "Simba | Mufasa | Scar | Nala | Lion King @ Lion",
            "Tigger | Rajah | Shere Khan @ Tiger", "Zazu @ Southern yellow-billed hornbill", "Rafiki @ Mandrill", "Eeyore @ Donkey", "Bambi @ White-tailed deer", "Abu @ Tufted capuchin", "Iago @ Scarlet macaw", "Sebastian @ Crab", "Hank | Ursula @ Octopus",
            "Dumbo @ Asian elephant", "Nick Wilde | Robin Hood | Tod | Nick @ Red fox", "Judy Hopps | Thumper | White Rabbit | Rabbit | Judy @ European rabbit", "Flash @ Sloth", "Remy | Ratatouille @ Brown rat", "Pongo | Perdita | 101 Dalmatians @ Dalmatian (dog)", "Meeko @ Raccoon",
            "Baloo | Winnie the Pooh | Pooh @ Brown bear", "Bagheera @ Black panther", "Kaa @ Indian python", "Pascal @ Panther chameleon", "Piglet | Pua @ Pig", "Jiminy Cricket | Cri-Kee @ Cricket (insect)", "Slinky Dog | Slinky @ Dachshund", "Lady @ English Cocker Spaniel", "Flower @ Striped skunk", "Heihei @ Chicken",
            "Mickey Mouse | Mickey | Minnie Mouse @ House mouse", "Donald Duck | Donald | Daisy Duck @ American Pekin", "Kala | Kerchak | Tarzan @ Gorilla", "Kevin @ Himalayan monal", "Francis @ Coccinella septempunctata", "Mr. Ray @ Spotted eagle ray", "Bruce @ Great white shark", "Bing Bong @ Cotton candy", "Olaf @ Snowman", "Chip and Dale | Chip | Dale @ Eastern chipmunk",
        ],
    },
    {
        category: "disney", prompt: "Which Disney or Pixar movie does this make you think of?", kind: "picture",
        items: [
            "Sleeping Beauty | Maleficent @ Spinning wheel", "Up @ Toy balloon", "Aladdin @ Oil lamp", "Beauty and the Beast @ Garden roses", "Snow White | Snow White and the Seven Dwarfs @ Apple", "Frozen @ Snowflake", "Cinderella @ Pumpkin", "Tangled | Rapunzel @ Sky lantern",
            "Mary Poppins @ Umbrella", "Coco @ Tagetes erecta", "Alice in Wonderland @ Pocket watch", "Toy Story @ Cowboy boot", "Winnie the Pooh @ Honey", "Ratatouille @ Ratatouille", "Moana @ Outrigger boat", "Brave @ Bow and arrow", "The Hunchback of Notre Dame | Hunchback of Notre Dame @ Notre-Dame de Paris",
            "Mulan @ Great Wall of China", "Cars @ Stock car racing", "Peter Pan @ Big Ben", "The Little Mermaid | Little Mermaid @ Fork", "Lady and the Tramp @ Spaghetti", "Hercules @ Mount Olympus", "Tarzan @ Liana", "The Sword in the Stone | Sword in the Stone @ Excalibur", "Pirates of the Caribbean @ Jolly Roger",
            "The Princess and the Frog | Princess and the Frog @ Frog", "A Bug's Life | Bugs Life @ Ant", "Monsters, Inc. | Monsters Inc | Monsters University @ Door", "The Incredibles | Incredibles @ Domino mask", "Encanto @ Colombia", "Soul @ Jazz piano", "Onward @ Van", "Turning Red @ Red panda", "Luca @ Cinque Terre", "Inside Out @ Marble (toy)", "Pocahontas @ Willow",
            "The Aristocats | Aristocats @ Turkish Angora", "The Jungle Book | Jungle Book @ Jungle", "Dumbo @ Circus", "WALL-E @ Landfill", "Lilo & Stitch | Lilo and Stitch @ Surfing",
        ],
    },
    {
        category: "disney", prompt: "Who is this?", kind: "picture",
        items: [
            "Mickey Mouse | Mickey @ Mickey Mouse", "Minnie Mouse | Minnie @ Minnie Mouse", "Buzz Lightyear | Buzz @ Buzz Lightyear", "Woody | Sheriff Woody @ Woody (Toy Story)", "Lightning McQueen | McQueen @ Lightning McQueen", "Captain Hook | Hook @ Captain Hook",
            "Tinker Bell | Tink @ Tinker Bell", "Jack Sparrow | Captain Jack Sparrow @ Jack Sparrow", "Winnie the Pooh | Pooh @ Winnie-the-Pooh", "Mad Hatter | The Mad Hatter @ Mad Hatter", "Oswald the Lucky Rabbit | Oswald @ Oswald the Lucky Rabbit", "Walt Disney @ Walt Disney", "Pluto @ Pluto (Disney)",
        ],
    },
    {
        category: "disney", prompt: "Which Disney movie is this poster from?", kind: "closeup",
        items: [
            "Snow White and the Seven Dwarfs | Snow White @ Snow White and the Seven Dwarfs (1937 film)", "Peter Pan @ Peter Pan (1953 film)", "Sleeping Beauty @ Sleeping Beauty (1959 film)", "Alice in Wonderland @ Alice in Wonderland (1951 film)", "Cinderella @ Cinderella (1950 film)",
            "Steamboat Willie @ Steamboat Willie", "Three Little Pigs | The Three Little Pigs @ Three Little Pigs (film)",
        ],
    },
    {
        category: "disney", prompt: "Which place or ride in a Disney park is this?", kind: "picture",
        items: [
            "Cinderella Castle | Cinderella's castle | Castle @ Cinderella Castle", "Sleeping Beauty Castle | Castle @ Sleeping Beauty Castle", "Space Mountain @ Space Mountain (Disneyland)", "Splash Mountain @ Splash Mountain", "Big Thunder Mountain | Big Thunder Mountain Railroad | Thunder Mountain @ Big Thunder Mountain Railroad",
            "Matterhorn | Matterhorn Bobsleds @ Matterhorn Bobsleds", "Jungle Cruise @ Jungle Cruise", "Mad Tea Party | Teacups | Tea cups @ Mad Tea Party", "Spaceship Earth | Epcot | Epcot ball @ Spaceship Earth (Epcot)", "Expedition Everest | Everest @ Expedition Everest", "Tree of Life @ Tree of Life (Disney)",
            "Galaxy's Edge | Star Wars Galaxy's Edge | Star Wars land @ Star Wars: Galaxy's Edge", "Monorail | Disney monorail @ Walt Disney World Monorail System", "Radiator Springs Racers | Radiator Springs | Cars Land @ Radiator Springs Racers", "Pixar Pal-A-Round | Mickey's Fun Wheel | Ferris wheel @ Pixar Pal-A-Round",
            "Slinky Dog Dash | Slinky Dog @ Slinky Dog Dash", "Peter Pan's Flight | Peter Pan @ Peter Pan's Flight", "Tron | Tron Lightcycle Run | Tron Lightcycle @ Tron Lightcycle Power Run", "Swiss Family Treehouse | Treehouse @ Swiss Family Treehouse", "Main Street Electrical Parade | Electrical Parade @ Main Street Electrical Parade",
            "Avatar Flight of Passage | Pandora | Flight of Passage @ Avatar Flight of Passage", "Disney Cruise Line | Disney cruise ship | Cruise ship | Disney Dream @ Disney Dream", "Finding Nemo Submarine Voyage | Submarine | Submarines @ Finding Nemo Submarine Voyage",
        ],
    },

    // ======================================= photos for other categories =======================================
    {
        category: "car-brands", prompt: "Which brand made this car?", kind: "picture",
        items: [
            "Ford @ Ford Mustang", "Ford @ Ford Model T", "Volkswagen | VW @ Volkswagen Beetle", "Volkswagen | VW @ Volkswagen Type 2", "Porsche @ Porsche 911", "Ferrari @ Ferrari F40", "Ferrari @ LaFerrari", "Lamborghini @ Lamborghini Countach", "Lamborghini @ Lamborghini Aventador", "Chevrolet | Chevy | Corvette @ Chevrolet Corvette", "Chevrolet | Chevy @ Chevrolet Camaro",
            "Tesla @ Tesla Cybertruck", "Tesla @ Tesla Model S", "Jeep @ Jeep Wrangler", "Mini | Mini Cooper | BMW @ Mini", "Smart | Smart car | Mercedes @ Smart Fortwo", "Fiat @ Fiat 500", "Rolls-Royce @ Rolls-Royce Phantom VIII", "Bugatti @ Bugatti Chiron", "Aston Martin @ Aston Martin DB5", "DeLorean @ DMC DeLorean",
            "Toyota @ Toyota Prius", "Mercedes-Benz | Mercedes @ Mercedes-Benz 300 SL", "Mercedes-Benz | Mercedes @ Mercedes-Benz G-Class", "Hummer @ Hummer H2", "Jaguar @ Jaguar E-Type", "Dodge @ Dodge Viper", "Nissan @ Nissan GT-R", "Mazda @ Mazda MX-5", "Honda @ Honda Civic", "BMW @ BMW i8", "Land Rover | Range Rover @ Land Rover Defender", "McLaren @ McLaren P1", "Cadillac @ Cadillac Eldorado", "Volvo @ Volvo 240", "Audi @ Audi R8", "Bentley @ Bentley Continental GT", "Subaru @ Subaru Outback", "Lincoln @ Lincoln Continental", "Citroën @ Citroën 2CV",
        ],
    },
    {
        category: "sports-teams", prompt: "Which team plays here?", kind: "picture",
        items: [
            "Green Bay Packers | Packers @ Lambeau Field", "Boston Red Sox | Red Sox @ Fenway Park", "Chicago Cubs | Cubs @ Wrigley Field", "New York Yankees | Yankees @ Yankee Stadium", "Dallas Cowboys | Cowboys @ AT&T Stadium", "New York Knicks | Knicks | New York Rangers | Rangers @ Madison Square Garden", "Los Angeles Dodgers | Dodgers @ Dodger Stadium",
            "Chicago Bears | Bears @ Soldier Field", "Kansas City Chiefs | Chiefs @ Arrowhead Stadium", "Seattle Seahawks | Seahawks @ Lumen Field", "San Francisco Giants | Giants @ Oracle Park", "Pittsburgh Steelers | Steelers @ Acrisure Stadium", "New Orleans Saints | Saints @ Caesars Superdome", "Las Vegas Raiders | Raiders @ Allegiant Stadium",
            "Golden State Warriors | Warriors @ Chase Center", "Toronto Blue Jays | Blue Jays @ Rogers Centre", "Baltimore Orioles | Orioles @ Oriole Park at Camden Yards", "New England Patriots | Patriots @ Gillette Stadium", "Minnesota Vikings | Vikings @ U.S. Bank Stadium", "Denver Broncos | Broncos @ Empower Field at Mile High", "Barcelona | FC Barcelona @ Camp Nou", "Manchester United | Man United @ Old Trafford",
            "Real Madrid @ Santiago Bernabéu Stadium", "Liverpool | Liverpool FC @ Anfield", "Kansas City Royals | Royals @ Kauffman Stadium",
        ],
    },
    {
        category: "periodic-table", prompt: "Which element is this?", kind: "picture",
        items: [
            "Gold @ Gold", "Silver @ Silver", "Copper @ Copper", "Mercury @ Mercury (element)", "Sulfur | Sulphur @ Sulfur", "Bromine @ Bromine", "Iodine @ Iodine", "Bismuth @ Bismuth", "Carbon @ Graphite", "Silicon @ Silicon", "Iron @ Iron", "Aluminum | Aluminium @ Aluminium", "Lead @ Lead", "Gallium @ Gallium", "Uranium @ Uranium", "Phosphorus @ Phosphorus", "Magnesium @ Magnesium", "Titanium @ Titanium", "Neon @ Neon lamp", "Helium @ Balloon", "Platinum @ Platinum", "Tungsten @ Tungsten", "Oxygen @ Liquid oxygen",
        ],
    },
    {
        category: "human-body", prompt: "Which body part is this?", kind: "picture",
        items: [
            "Tooth | Teeth | Molar @ Human tooth", "Eye @ Human eye", "Ear @ Ear", "Brain @ Human brain", "Heart @ Heart", "Hand @ Hand", "Foot | Feet @ Foot", "Tongue @ Tongue", "Lips | Mouth @ Lip", "Nose @ Human nose", "Spine | Backbone | Vertebral column @ Vertebral column", "Rib cage | Ribs @ Rib cage", "Pelvis | Hips | Hip bone @ Pelvis", "Elbow @ Elbow", "Knee @ Knee", "Belly button | Navel @ Navel", "Eyebrow @ Eyebrow", "Eyelashes | Eyelash @ Eyelash", "Thumb @ Thumb", "Beard @ Beard", "Lungs | Lung @ Lung", "Liver @ Liver", "Stomach @ Stomach", "Dimple | Dimples | Cheek @ Dimple", "Freckles | Freckle @ Freckle",
        ],
    },
    {
        category: "mythology", prompt: "Which god, hero or creature is this?", kind: "picture",
        items: [
            "Medusa @ Medusa", "Zeus @ Zeus", "Poseidon | Neptune @ Poseidon", "Athena @ Athena", "Aphrodite | Venus @ Aphrodite", "Centaur @ Centaur", "Minotaur @ Minotaur", "Pegasus @ Pegasus", "Atlas @ Atlas (mythology)", "Icarus @ Icarus", "Cerberus @ Cerberus", "Hydra @ Lernaean Hydra", "Sphinx @ Great Sphinx of Giza", "Anubis @ Anubis", "Horus @ Horus", "Thor @ Thor", "Odin @ Odin", "Cupid | Eros @ Cupid", "Ganesha | Ganesh @ Ganesha", "Buddha | The Buddha @ The Buddha", "Unicorn @ Unicorn", "Dragon @ Dragon", "Griffin @ Griffin", "Mermaid @ Mermaid", "Phoenix @ Phoenix (mythology)", "Kraken @ Kraken", "Gargoyle @ Gargoyle", "Werewolf @ Werewolf", "Robin Hood @ Robin Hood", "King Arthur | Arthur @ King Arthur", "Trojan Horse @ Trojan Horse", "Narcissus @ Narcissus (mythology)", "Shiva @ Shiva", "Bigfoot | Sasquatch @ Bigfoot", "Loch Ness Monster | Nessie @ Loch Ness Monster", "Faun | Satyr | Pan @ Faun",
        ],
    },
    {
        category: "video-games", prompt: "Name this console or gadget", kind: "picture",
        items: [
            "NES | Nintendo Entertainment System | Nintendo @ Nintendo Entertainment System", "Super Nintendo | SNES | Super Nintendo Entertainment System @ Super Nintendo Entertainment System", "Nintendo 64 | N64 @ Nintendo 64", "GameCube | Nintendo GameCube @ GameCube", "Wii | Nintendo Wii @ Wii", "Game Boy @ Game Boy", "Game Boy Advance | GBA @ Game Boy Advance", "Nintendo DS | DS @ Nintendo DS", "Virtual Boy @ Virtual Boy",
            "PlayStation | PS1 | PlayStation 1 @ PlayStation (console)", "PlayStation 2 | PS2 @ PlayStation 2", "PlayStation 5 | PS5 @ PlayStation 5", "PSP | PlayStation Portable @ PlayStation Portable", "Xbox | Original Xbox @ Xbox (console)", "Sega Genesis | Mega Drive | Genesis | Sega Mega Drive @ Sega Genesis", "Game Gear | Sega Game Gear @ Game Gear", "Atari 2600 | Atari @ Atari 2600",
            "Commodore 64 | C64 @ Commodore 64", "Steam Deck @ Steam Deck", "Kinect | Xbox Kinect @ Kinect", "Power Glove @ Power Glove", "Light gun | Zapper | NES Zapper @ NES Zapper", "Joystick @ Joystick", "Dance pad | Dance mat @ Dance pad", "Arcade machine | Arcade cabinet | Arcade game @ Arcade cabinet", "Tamagotchi @ Tamagotchi", "Oculus Rift | VR headset @ Oculus Rift",
        ],
    },
    {
        category: "scary-movies", prompt: "Which old scary movie is this from?", kind: "closeup",
        items: [
            "Nosferatu @ Nosferatu", "Dracula @ Dracula (1931 English-language film)", "Frankenstein @ Frankenstein (1931 film)", "The Mummy | Mummy @ The Mummy (1932 film)", "Bride of Frankenstein | The Bride of Frankenstein @ Bride of Frankenstein", "King Kong @ King Kong (1933 film)", "Creature from the Black Lagoon @ Creature from the Black Lagoon",
            "The Phantom of the Opera | Phantom of the Opera @ The Phantom of the Opera (1925 film)", "The Invisible Man | Invisible Man @ The Invisible Man (1933 film)", "Psycho @ Psycho (1960 film)", "The Birds | Birds @ The Birds (film)", "The Cabinet of Dr. Caligari | Cabinet of Dr Caligari | Caligari @ The Cabinet of Dr. Caligari", "House on Haunted Hill @ House on Haunted Hill", "Godzilla @ Godzilla (1954 film)",
        ],
    },
    {
        category: "world-capitals", prompt: "Which capital city is this?", kind: "picture",
        items: [
            "Paris @ Eiffel Tower", "London @ Tower Bridge", "Rome @ Colosseum", "Berlin @ Brandenburg Gate", "Moscow @ Saint Basil's Cathedral", "Washington D.C. | Washington | DC @ United States Capitol", "Athens @ Parthenon", "Beijing @ Forbidden City", "Tokyo @ Tokyo Tower", "Brussels @ Atomium", "Copenhagen @ Nyhavn", "Prague @ Charles Bridge", "Budapest @ Hungarian Parliament Building", "Vienna @ Schönbrunn Palace", "Kuala Lumpur @ Petronas Towers", "Bangkok @ Wat Arun", "New Delhi | Delhi @ India Gate", "Cairo @ Great Pyramid of Giza",
            "Lisbon @ Belém Tower", "Seoul @ Gyeongbokgung", "Amsterdam @ Canals of Amsterdam", "Dublin @ Ha'penny Bridge", "Edinburgh @ Edinburgh Castle", "Oslo @ Oslo Opera House", "Reykjavik @ Hallgrímskirkja", "Havana @ El Capitolio", "Abu Dhabi @ Sheikh Zayed Grand Mosque", "Buenos Aires @ Obelisco de Buenos Aires", "Singapore @ Marina Bay Sands", "Ottawa @ Parliament Hill", "Canberra @ Parliament House, Canberra", "Hanoi @ Turtle Tower", "Brasília @ Cathedral of Brasília", "Mexico City @ Palacio de Bellas Artes",
        ],
    },
    {
        category: "science-class", prompt: "What is this?", kind: "picture",
        items: [
            "Microscope @ Optical microscope", "Telescope @ Telescope", "Test tube | Test tubes @ Test tube", "Beaker @ Beaker (laboratory equipment)", "Bunsen burner @ Bunsen burner", "Erlenmeyer flask | Flask | Conical flask @ Erlenmeyer flask", "Petri dish @ Petri dish", "Magnet | Bar magnet | Horseshoe magnet @ Magnet", "Compass @ Compass", "Thermometer @ Thermometer", "DNA | Double helix @ DNA", "Atom @ Atom", "Fossil | Ammonite @ Fossil", "Volcano @ Volcano", "Prism @ Prism (optics)", "Lightning @ Lightning", "Periodic table @ Periodic table", "Tuning fork @ Tuning fork", "Pipette @ Pipette", "Scale | Balance | Weighing scale @ Balance scale", "Hourglass @ Hourglass", "Skeleton @ Skeleton", "Tadpole | Tadpoles @ Tadpole", "Cocoon | Chrysalis | Pupa @ Pupa", "Crystal | Quartz | Crystals @ Quartz", "Solar system @ Solar System", "Pendulum @ Pendulum", "Safety goggles | Goggles @ Goggles", "Bacteria @ Bacteria", "Pulley @ Pulley",
        ],
    },

    // ======================================= more Disney =======================================
    {
        category: "disney", prompt: "Which Disney or Pixar movie is this?", kind: "emoji",
        items: [
            "🦁👑 => The Lion King | Lion King", "❄️👭⛄ => Frozen", "🐠🔍 => Finding Nemo", "🏠🎈👴 => Up", "🐀👨‍🍳🥖 => Ratatouille", "🤖🌱🚀 => WALL-E", "🧸🤠🚀 => Toy Story", "👸🍎💤 => Snow White | Snow White and the Seven Dwarfs", "🐘👂🎪 => Dumbo", "🌹👸👹 => Beauty and the Beast",
            "🌊🧜‍♀️🦀 => The Little Mermaid | Little Mermaid", "👠🕛🎃 => Cinderella", "🧞‍♂️🪔🐒 => Aladdin", "👧🏽🌊⛵🐓 => Moana", "💀🎸👦 => Coco", "😀😢😡🧠 => Inside Out", "🔴🐼👧 => Turning Red", "🦸‍♂️🦸‍♀️👧👦👶 => The Incredibles | Incredibles", "🏎️🏁⚡ => Cars", "👁️👹🚪 => Monsters, Inc. | Monsters Inc", "👸🐸 => The Princess and the Frog | Princess and the Frog",
            "🤥🪵👦 => Pinocchio", "🦌🌲🔥 => Bambi", "🏹👩‍🦰🐻 => Brave", "👧🐇🕳️🎩 => Alice in Wonderland", "🐶🐶💯1️⃣ => 101 Dalmatians | One Hundred and One Dalmatians", "🧚🏴‍☠️🐊 => Peter Pan", "👱‍♀️💇🏰🍳 => Tangled | Rapunzel", "🐶🍝🐕 => Lady and the Tramp", "👩⚔️🐉🇨🇳 => Mulan", "🏠✨🦋👓 => Encanto", "🐰👮🦊 => Zootopia", "🤖⚪🎈👦 => Big Hero 6", "👽💙🌺🏄 => Lilo & Stitch | Lilo and Stitch",
            "🐜🎪 => A Bug's Life | Bugs Life", "🔥💧❤️ => Elemental", "🎹👻🐱 => Soul", "☂️👩🎶 => Mary Poppins", "🏛️💪⚡ => Hercules", "🔔⛪🇫🇷 => The Hunchback of Notre Dame | Hunchback of Notre Dame", "🦍🌿👨 => Tarzan", "🐱🎷🇫🇷 => The Aristocats | Aristocats", "🎮👊🍬 => Wreck-It Ralph | Ralph Breaks the Internet", "🐻🍯🎈 => Winnie the Pooh", "💤👸🐉🌹 => Sleeping Beauty", "🗡️🪨👦👑 => The Sword in the Stone | Sword in the Stone", "🍃🏹👩🏽🛶 => Pocahontas", "🎃💀🎄 => The Nightmare Before Christmas | Nightmare Before Christmas",
        ],
    },
    {
        category: "disney", prompt: "Fill in the missing word of the Disney song", kind: "blank",
        items: [
            "Let It ____ => Go", "A Whole New ____ => World", "Hakuna ____ => Matata", "Circle of ____ => Life", "Can You Feel the ____ Tonight => Love", "I Just Can't Wait to Be ____ => King", "Under the ____ => Sea", "Part of Your ____ => World", "Kiss the ____ => Girl", "Poor Unfortunate ____ => Souls", "Be Our ____ => Guest", "Tale as Old as ____ => Time", "Friend Like ____ => Me", "Prince ____ => Ali", "You've Got a ____ in Me => Friend",
            "Colors of the ____ => Wind", "I'll Make a ____ Out of You => Man", "Do You Want to Build a ____? => Snowman", "Love Is an Open ____ => Door", "For the First Time in ____ => Forever", "Into the ____ => Unknown", "How Far I'll ____ => Go", "You're ____ (Maui) => Welcome", "We Don't Talk About ____ => Bruno", "Surface ____ => Pressure", "Remember ____ (Coco) => Me", "When You Wish Upon a ____ => Star", "Some Day My ____ Will Come => Prince", "Whistle While You ____ => Work", "Heigh-____ => Ho", "Bibbidi-Bobbidi-____ => Boo",
            "A Dream Is a Wish Your ____ Makes => Heart", "The Bare ____ => Necessities", "I Wan'na Be Like ____ => You", "A Spoonful of ____ => Sugar", "Chim Chim ____ => Cher-ee | Cheree", "Zip-a-Dee-Doo-____ => Dah", "It's a Small ____ => World", "Go the ____ (Hercules) => Distance", "Zero to ____ => Hero", "I See the ____ (Tangled) => Light", "When Will My Life ____? => Begin", "Almost ____ (Tiana) => There", "You Can Fly! You Can ____! => Fly", "Ev'rybody Wants to Be a ____ => Cat", "Once Upon a ____ (Sleeping Beauty) => Dream", "Just Around the ____ (Pocahontas) => Riverbend | River Bend", "You'll Be in My ____ (Tarzan) => Heart", "What's This? sung by Jack ____ => Skellington",
        ],
    },
    {
        category: "disney", prompt: "Who says this?", kind: "clue",
        items: [
            "To infinity and beyond! => Buzz Lightyear | Buzz", "Just keep swimming => Dory", "Some people are worth melting for => Olaf", "Ka-chow! => Lightning McQueen | McQueen", "I am your father's brother... Long live the king! => Scar", "Mirror, mirror on the wall => Evil Queen | The Evil Queen | The Queen", "I'm late! I'm late! => White Rabbit | The White Rabbit", "Squirrel! => Dug", "Oh, bother => Winnie the Pooh | Pooh",
            "We're all mad here => Cheshire Cat | The Cheshire Cat", "Phenomenal cosmic powers! Itty-bitty living space => Genie | The Genie", "Ohana means family => Stitch | Lilo", "Anyone can cook => Gusteau | Chef Gusteau", "Where is my super suit? => Frozone", "There's a snake in my boot => Woody | Sheriff Woody", "Fish are friends, not food => Bruce", "I never look back, darling. It distracts from the now => Edna Mode | Edna",
            "On a scale of one to ten, how would you rate your pain? => Baymax", "Remember who you are => Mufasa", "Adventure is out there! => Charles Muntz | Muntz | Ellie | Carl", "Righteous! Righteous! => Crush", "No one's slick as ____, no one's quick as him => Gaston", "I'm surrounded by idiots => Scar", "I'll get you, Pan, if it's the last thing I do! => Captain Hook | Hook", "Asante sana, squash banana => Rafiki", "Dishonor on your cow! => Mushu",
        ],
    },
    {
        category: "disney", prompt: "Which movie is this villain from?", kind: "clue",
        items: [
            "Ursula => The Little Mermaid | Little Mermaid", "Jafar => Aladdin", "Scar => The Lion King | Lion King", "Gaston => Beauty and the Beast", "The fairy with black horns, Maleficent => Sleeping Beauty", "Cruella de Vil => 101 Dalmatians | One Hundred and One Dalmatians | Cruella", "Captain Hook => Peter Pan", "Hades => Hercules", "Shan Yu => Mulan", "Judge Frollo => The Hunchback of Notre Dame | Hunchback of Notre Dame", "Governor Ratcliffe => Pocahontas", "Mother Gothel => Tangled", "Dr. Facilier => The Princess and the Frog | Princess and the Frog", "Prince Hans => Frozen", "Lady Tremaine => Cinderella", "The Queen of Hearts => Alice in Wonderland",
            "Shere Khan => The Jungle Book | Jungle Book", "Syndrome => The Incredibles | Incredibles", "Randall Boggs => Monsters, Inc. | Monsters Inc", "Lotso => Toy Story 3 | Toy Story", "Stinky Pete => Toy Story 2 | Toy Story", "Hopper => A Bug's Life | Bugs Life", "Chick Hicks => Cars", "Chef Skinner => Ratatouille", "Charles Muntz => Up", "Ernesto de la Cruz => Coco", "Tamatoa => Moana", "King Candy => Wreck-It Ralph", "Bellwether => Zootopia", "Yzma => The Emperor's New Groove | Emperor's New Groove", "Clayton => Tarzan", "Stromboli => Pinocchio", "Prince John => Robin Hood", "Madam Mim => The Sword in the Stone | Sword in the Stone", "Edgar the butler => The Aristocats | Aristocats", "Oogie Boogie => The Nightmare Before Christmas | Nightmare Before Christmas", "Professor Ratigan => The Great Mouse Detective | Great Mouse Detective", "AUTO => WALL-E", "Darla, the fish-shaking niece => Finding Nemo", "Yokai => Big Hero 6",
        ],
    },
    {
        category: "disney", prompt: "Which Disney character or movie, without vowels?", kind: "vowels",
        items: [
            "Mickey Mouse", "Donald Duck", "Snow White", "Cinderella", "Pinocchio", "Peter Pan", "Tinker Bell", "Captain Hook", "Winnie the Pooh", "Robin Hood", "Sleeping Beauty", "The Jungle Book", "The Little Mermaid", "Beauty and the Beast", "The Lion King", "Toy Story", "Buzz Lightyear", "Finding Nemo", "Monsters, Inc.", "Lightning McQueen", "Tangled", "Frozen", "Zootopia", "Encanto", "Inside Out", "Big Hero 6", "Lilo & Stitch | Lilo and Stitch", "Hercules", "Pocahontas", "Quasimodo", "Maleficent", "Cruella de Vil", "Fairy Godmother", "Mary Poppins", "Ratatouille", "Turning Red", "Wreck-It Ralph", "Cheshire Cat", "Jack Skellington", "Scrooge McDuck",
        ],
    },

    // ======================================= turned around =======================================
    { category: "world-capitals", prompt: "Which country has this capital?", kind: "clue", items: turnAround("world-capitals", { "United States": "USA | America | US", "United Kingdom": "UK | England | Great Britain", "Czech Republic": "Czechia", "Netherlands": "Holland", "Turkey": "Türkiye", "South Korea": "Korea", "United Arab Emirates": "UAE", "Democratic Republic of the Congo": "Congo | DRC", "Bosnia and Herzegovina": "Bosnia" }) },
    { category: "state-capitals", prompt: "Which state has this capital?", kind: "clue", items: turnAround("state-capitals") },
    {
        category: "state-capitals", prompt: "Which state capital, without vowels?", kind: "vowels",
        items: [
            "Montgomery", "Juneau", "Phoenix", "Little Rock", "Sacramento", "Denver", "Hartford", "Tallahassee", "Atlanta", "Honolulu", "Springfield", "Indianapolis", "Des Moines", "Topeka", "Frankfort", "Baton Rouge", "Annapolis", "Boston", "Lansing", "Saint Paul | St Paul", "Jackson", "Jefferson City", "Helena", "Lincoln", "Carson City", "Concord", "Trenton", "Santa Fe", "Albany", "Raleigh", "Bismarck", "Columbus", "Oklahoma City", "Harrisburg", "Providence", "Nashville", "Austin", "Salt Lake City", "Montpelier", "Richmond", "Olympia", "Charleston", "Madison", "Cheyenne",
        ],
    },
    { category: "sports-teams", prompt: "Which city, state or school does this team play for?", kind: "clue", items: turnAround("sports-teams", { "Golden State": "San Francisco", "New England": "Boston | Massachusetts", "Tampa Bay": "Tampa", "Minnesota": "Minneapolis", "Indiana": "Indianapolis", "Utah": "Salt Lake City", "Vegas": "Las Vegas", "Carolina": "Charlotte | Raleigh", "Tennessee": "Nashville", "Arizona": "Phoenix", "Texas": "Arlington | Dallas", "Colorado": "Denver", "Florida": "Miami" }) },
    { category: "secret-identities", prompt: "What is this hero's or villain's real name?", kind: "clue", items: turnAround("secret-identities", { "Logan / James Howlett": "Logan | James Howlett" }, ["Clown Prince of Crime", "Shuri"]) },
    { category: "famous-sidekicks", prompt: "Who is this character's famous partner?", kind: "clue", items: turnAround("famous-sidekicks", { "Woody": "Sheriff Woody", "Steve on Blue's Clues": "Steve", "Rocky the squirrel": "Rocky" }, ["Buzz Lightyear", "R2-D2", "Luke Skywalker", "Olaf's queen friend with ice powers", "Superman", "Homer Simpson", "Marlin", "Peanut butter", "Salt"]) },

    // ======================================= superheroes, games, anime, movies =======================================
    {
        category: "secret-identities", prompt: "Which hero or villain is this?", kind: "emoji",
        items: [
            "🕷️👨 => Spider-Man", "🦇👨 => Batman", "🐜👨 => Ant-Man", "🐱👩 => Catwoman", "🔨⚡ => Thor", "🐆⚫ => Black Panther", "⚡🏃‍♂️ => The Flash | Flash", "🔱🌊🐟 => Aquaman", "🐧☂️ => The Penguin | Penguin", "🃏😂 => The Joker | Joker", "🟢💍 => Green Lantern", "🟢🏹 => Green Arrow", "🟢💪😡 => The Hulk | Hulk", "🛡️⭐🇺🇸 => Captain America", "❤️🤖🚀 => Iron Man", "🔥💀🏍️ => Ghost Rider", "🧊🥶👨 => Mr. Freeze | Iceman", "🌿💋👩 => Poison Ivy", "❓🟢🎩 => The Riddler | Riddler", "🦝🔫 => Rocket Raccoon | Rocket", "🌳👶 => Groot | Baby Groot", "⚫🕷️👩 => Black Widow", "🏹👁️🦅 => Hawkeye", "🧲👴 => Magneto", "🌙🛡️⚪ => Moon Knight", "🌩️👩‍🦳 => Storm", "🔮🧙‍♂️🧣 => Doctor Strange | Dr Strange", "🐙👓🧪 => Doctor Octopus | Doc Ock",
        ],
    },
    {
        category: "video-games", prompt: "Which game or series is this?", kind: "emoji",
        items: [
            "🍄👨‍🔧🏰 => Super Mario | Mario | Super Mario Bros", "🟡👻👻 => Pac-Man", "🦔💨💍 => Sonic | Sonic the Hedgehog", "🐦😡🐷 => Angry Birds", "🍬💥 => Candy Crush", "⛏️🟫🐷💥 => Minecraft", "🦍🛢️🍌 => Donkey Kong", "🚗🍌🐢🏁 => Mario Kart", "🧟🌻🌱 => Plants vs. Zombies", "🐸🚗🛣️ => Frogger", "🏝️🦝🏠🎣 => Animal Crossing", "🚗⚽🚀 => Rocket League", "👾👾👾🔫 => Space Invaders", "🐍📱🍎 => Snake", "🚌🪂🏝️🔫 => Fortnite", "🚀🔪🤫 => Among Us", "🍓🔪🍉 => Fruit Ninja", "🐻🍕🌙😱 => Five Nights at Freddy's | FNAF", "🦢🔔😈 => Untitled Goose Game", "☕👨😈🎲 => Cuphead", "👨‍🌾🐔🌽 => Stardew Valley", "🐦🟩🕹️ => Flappy Bird", "🦆🔫🐕 => Duck Hunt", "🥚⚡🔴⚪ => Pokémon", "👸💚🗡️🛡️ => The Legend of Zelda | Legend of Zelda | Zelda", "🎸🔴🟡🔵 => Guitar Hero", "🕺⬆️⬇️⬅️➡️ => Dance Dance Revolution | DDR",
        ],
    },
    {
        category: "video-games", prompt: "Which game, without vowels?", kind: "vowels",
        items: [
            "Minecraft", "Fortnite", "Tetris", "Super Mario", "Grand Theft Auto", "Call of Duty", "Red Dead Redemption", "The Legend of Zelda | Legend of Zelda | Zelda", "Animal Crossing", "Mortal Kombat", "Street Fighter", "Resident Evil", "Final Fantasy", "Assassin's Creed", "World of Warcraft", "League of Legends", "Overwatch", "Rocket League", "Candy Crush", "Angry Birds", "Donkey Kong", "Space Invaders", "Kingdom Hearts", "Metal Gear Solid", "God of War", "Elden Ring", "Dark Souls", "The Last of Us", "Stardew Valley", "Guitar Hero", "Roblox", "The Sims", "Cyberpunk 2077", "Hollow Knight", "Silent Hill", "Splatoon", "Apex Legends", "Valorant", "Genshin Impact", "Left 4 Dead",
        ],
    },
    {
        category: "anime", prompt: "Which anime or character, without vowels?", kind: "vowels",
        items: [
            "Naruto", "Dragon Ball", "One Piece", "Death Note", "Demon Slayer", "Sailor Moon", "Attack on Titan", "My Hero Academia", "Fullmetal Alchemist", "Cowboy Bebop", "Spirited Away", "Pokémon", "Pikachu", "Chainsaw Man", "Tokyo Ghoul", "Sword Art Online", "Jujutsu Kaisen", "Black Clover", "Fairy Tail", "Soul Eater", "Princess Mononoke", "My Neighbor Totoro", "Howl's Moving Castle", "Kiki's Delivery Service", "Monkey D. Luffy", "Kakashi Hatake", "Vegeta", "Hunter x Hunter", "One Punch Man", "Solo Leveling", "Blue Lock", "Digimon", "Fruits Basket", "Ghost in the Shell", "Vinland Saga",
        ],
    },
    {
        category: "scary-movies", prompt: "Which scary movie is this?", kind: "emoji",
        items: [
            "🤡🎈🩸 => It", "🦈🏊‍♀️😱 => Jaws", "🔪🚿🏨 => Psycho", "🐦🐦😱 => The Birds | Birds", "📼📺👧 => The Ring | Ring", "🎃🔪😷 => Halloween", "🤫👂👽 => A Quiet Place | Quiet Place", "🙈🐦📦 => Bird Box", "👨‍🌾👽🌾 => Signs", "🪓🏨❄️👯‍♀️ => The Shining | Shining", "🏒😷🏕️ => Friday the 13th", "🐶🦠🩸 => Cujo", "🚗😈 => Christine", "🐍✈️ => Snakes on a Plane", "🧛🌹🦇 => Dracula", "⚡🧟👨‍🔬 => Frankenstein", "🌽👦👧🔪 => Children of the Corn", "🛏️😴🔪✋ => A Nightmare on Elm Street | Nightmare on Elm Street", "😁💀 => Smile", "🤖👧💃🔪 => M3GAN | Megan", "🐜🐜🕷️🏠 => Arachnophobia", "👻📞🔪 => Scream", "🧟🚆🇰🇷 => Train to Busan", "🩸👑👗🔥 => Carrie", "👽🥚🚀 => Alien",
        ],
    },
    {
        category: "scary-movies", prompt: "Which scary movie, without vowels?", kind: "vowels",
        items: [
            "Halloween", "The Exorcist", "The Shining", "Friday the 13th", "Get Out", "Hereditary", "Midsommar", "The Conjuring", "Annabelle", "Insidious", "Poltergeist", "Paranormal Activity", "The Blair Witch Project", "Final Destination", "Child's Play", "Candyman", "Hellraiser", "The Descent", "The Babadook", "Rosemary's Baby", "Dawn of the Dead", "The Silence of the Lambs | Silence of the Lambs", "The Texas Chainsaw Massacre | Texas Chainsaw Massacre", "Pet Sematary", "The Cabin in the Woods | Cabin in the Woods", "Bride of Frankenstein | The Bride of Frankenstein", "Nosferatu", "Gremlins", "Beetlejuice", "The Lost Boys", "Jennifer's Body", "Terrifier", "Sinister", "Dracula",
        ],
    },
    {
        category: "musicals", prompt: "Which musical is this song from?", kind: "clue",
        items: [
            "Defying Gravity => Wicked", "Popular => Wicked", "My Shot => Hamilton", "The Room Where It Happens => Hamilton", "Seasons of Love => Rent", "I Dreamed a Dream => Les Misérables | Les Mis", "On My Own => Les Misérables | Les Mis", "Do You Hear the People Sing? => Les Misérables | Les Mis", "Memory => Cats", "The Music of the Night => The Phantom of the Opera | Phantom of the Opera", "Tomorrow => Annie", "It's the Hard Knock Life => Annie", "Summer Nights => Grease", "Greased Lightnin' => Grease", "All That Jazz => Chicago", "Cell Block Tango => Chicago", "Dancing Queen => Mamma Mia! | Mamma Mia", "Tonight => West Side Story", "America => West Side Story", "Do-Re-Mi => The Sound of Music | Sound of Music", "My Favorite Things => The Sound of Music | Sound of Music", "Edelweiss => The Sound of Music | Sound of Music",
            "You Can't Stop the Beat => Hairspray", "Good Morning Baltimore => Hairspray", "Suddenly Seymour => Little Shop of Horrors", "Matchmaker => Fiddler on the Roof", "Sunrise, Sunset => Fiddler on the Roof", "Hello! (doorbells) => The Book of Mormon | Book of Mormon", "You Will Be Found => Dear Evan Hansen", "Waving Through a Window => Dear Evan Hansen", "She Used to Be Mine => Waitress", "Don't Cry for Me Argentina => Evita", "One (singular sensation) => A Chorus Line | Chorus Line", "The Rain in Spain => My Fair Lady", "I Could Have Danced All Night => My Fair Lady", "Seventy-Six Trombones => The Music Man | Music Man", "Luck Be a Lady => Guys and Dolls", "Don't Rain on My Parade => Funny Girl", "Consider Yourself => Oliver!", "Food, Glorious Food => Oliver!", "Oh, What a Beautiful Mornin' => Oklahoma!", "Getting to Know You => The King and I | King and I", "Some Enchanted Evening => South Pacific", "Ol' Man River => Show Boat", "You'll Never Walk Alone => Carousel", "Aquarius / Let the Sunshine In => Hair", "Day by Day => Godspell", "Any Dream Will Do => Joseph and the Amazing Technicolor Dreamcoat | Joseph", "When I Grow Up => Matilda", "Sweet Transvestite => The Rocky Horror Show | Rocky Horror | Rocky Horror Show | Rocky Horror Picture Show",
        ],
    },
    {
        category: "popular-books", prompt: "Who wrote this?", kind: "clue",
        items: [
            "Harry Potter => J.K. Rowling | Rowling", "The Hobbit => J.R.R. Tolkien | Tolkien", "The Chronicles of Narnia => C.S. Lewis | Lewis", "Matilda => Roald Dahl | Dahl", "The Cat in the Hat => Dr. Seuss | Doctor Seuss", "Romeo and Juliet => William Shakespeare | Shakespeare", "Pride and Prejudice => Jane Austen | Austen", "Oliver Twist => Charles Dickens | Dickens", "1984 => George Orwell | Orwell", "The Great Gatsby => F. Scott Fitzgerald | Fitzgerald", "The Old Man and the Sea => Ernest Hemingway | Hemingway", "Of Mice and Men => John Steinbeck | Steinbeck", "To Kill a Mockingbird => Harper Lee", "The Catcher in the Rye => J.D. Salinger | Salinger", "Frankenstein => Mary Shelley | Shelley", "Dracula => Bram Stoker | Stoker", "The Raven => Edgar Allan Poe | Poe", "Moby-Dick => Herman Melville | Melville", "Tom Sawyer => Mark Twain | Twain", "Little Women => Louisa May Alcott | Alcott", "War and Peace => Leo Tolstoy | Tolstoy", "Crime and Punishment => Fyodor Dostoevsky | Dostoevsky | Dostoyevsky", "It => Stephen King | King", "The Da Vinci Code => Dan Brown | Brown", "The Hunger Games => Suzanne Collins | Collins",
            "Twilight => Stephenie Meyer | Meyer", "A Game of Thrones => George R.R. Martin | Martin", "The Handmaid's Tale => Margaret Atwood | Atwood", "Jurassic Park => Michael Crichton | Crichton", "Murder on the Orient Express => Agatha Christie | Christie", "Sherlock Holmes => Arthur Conan Doyle | Conan Doyle | Doyle", "The Fault in Our Stars => John Green | Green", "Percy Jackson => Rick Riordan | Riordan", "Winnie-the-Pooh => A.A. Milne | Milne", "Where the Wild Things Are => Maurice Sendak | Sendak", "The Very Hungry Caterpillar => Eric Carle | Carle", "Charlotte's Web => E.B. White | White", "Goosebumps => R.L. Stine | Stine", "Becoming => Michelle Obama", "It Ends with Us => Colleen Hoover | Hoover", "Alice's Adventures in Wonderland => Lewis Carroll | Carroll", "Treasure Island => Robert Louis Stevenson | Stevenson", "Don Quixote => Miguel de Cervantes | Cervantes", "The Odyssey => Homer", "Beloved => Toni Morrison | Morrison", "The Alchemist => Paulo Coelho | Coelho", "Dune => Frank Herbert | Herbert", "Fahrenheit 451 => Ray Bradbury | Bradbury",
        ],
    },

    // ======================================= clues for photo categories and school subjects =======================================
    {
        category: "presidents", prompt: "Which president is this about?", kind: "clue",
        items: [
            "First president => George Washington | Washington", "Freed the slaves with the Emancipation Proclamation => Abraham Lincoln | Lincoln", "Wrote most of the Declaration of Independence => Thomas Jefferson | Jefferson", "Shot in Dallas in 1963 => John F. Kennedy | JFK | Kennedy | John Kennedy", "Resigned after Watergate => Richard Nixon | Nixon", "First Black president => Barack Obama | Obama", "The only one elected four times => Franklin D. Roosevelt | FDR | Franklin Roosevelt | Roosevelt", "The teddy bear is named after him => Theodore Roosevelt | Teddy Roosevelt | Roosevelt", "He was a peanut farmer => Jimmy Carter | Carter", "He was a Hollywood actor => Ronald Reagan | Reagan", "Host of The Apprentice => Donald Trump | Trump", "The heaviest president => William Howard Taft | Taft", "Shot at Ford's Theatre => Abraham Lincoln | Lincoln", "He played saxophone on TV => Bill Clinton | Clinton", "Led the Allies on D-Day as a general => Dwight D. Eisenhower | Eisenhower | Ike | Dwight Eisenhower", "Won the Civil War as a Union general => Ulysses S. Grant | Grant | Ulysses Grant", "On the 20 dollar bill => Andrew Jackson | Jackson", "On the 1 dollar bill => George Washington | Washington", "On the 5 dollar bill => Abraham Lincoln | Lincoln", "On the 50 dollar bill => Ulysses S. Grant | Grant | Ulysses Grant", "On the 2 dollar bill => Thomas Jefferson | Jefferson", "On the dime => Franklin D. Roosevelt | FDR | Franklin Roosevelt | Roosevelt", "On the half dollar => John F. Kennedy | JFK | Kennedy",
            "Father of the Constitution, only 5 foot 4 => James Madison | Madison", "He said Europe should stay out of the Americas: his Doctrine => James Monroe | Monroe", "Died about a month after his inauguration => William Henry Harrison | Harrison", "Ordered the atomic bombs dropped on Japan => Harry S. Truman | Truman | Harry Truman", "President during World War I => Woodrow Wilson | Wilson", "President when the Great Depression began => Herbert Hoover | Hoover", "Quiet Cal => Calvin Coolidge | Coolidge", "Took over after Nixon resigned => Gerald Ford | Ford", "Took over after Kennedy was shot => Lyndon B. Johnson | LBJ | Johnson | Lyndon Johnson", "President on September 11, 2001 => George W. Bush | Bush | George Bush", "Oldest when he left office, at 82 => Joe Biden | Biden", "First with two terms that weren't in a row => Grover Cleveland | Cleveland", "First to live in the White House => John Adams | Adams", "Never married => James Buchanan | Buchanan", "Shot in Buffalo in 1901 => William McKinley | McKinley", "The first to be impeached, after Lincoln => Andrew Johnson | Johnson", "Tear down this wall! => Ronald Reagan | Reagan", "Ask not what your country can do for you => John F. Kennedy | JFK | Kennedy", "The only thing we have to fear is fear itself => Franklin D. Roosevelt | FDR | Franklin Roosevelt | Roosevelt", "Speak softly and carry a big stick => Theodore Roosevelt | Teddy Roosevelt | Roosevelt", "Yes we can => Barack Obama | Obama", "The buck stops here => Harry S. Truman | Truman | Harry Truman", "I like ____ (his campaign button) => Ike | Eisenhower | Dwight D. Eisenhower", "I am not a crook => Richard Nixon | Nixon", "Read my lips: no new taxes => George H. W. Bush | Bush | George Bush",
        ],
    },
    {
        category: "holidays", prompt: "Which holiday or special day is this?", kind: "clue",
        items: [
            "February 14 => Valentine's Day | Valentines", "October 31 => Halloween", "December 25 => Christmas | Christmas Day", "December 31 => New Year's Eve", "January 1 => New Year's Day | New Years", "July 4 in the U.S. => Independence Day | Fourth of July | 4th of July", "March 17 => Saint Patrick's Day | St Patrick's Day | St Patricks", "April 1 => April Fools' Day | April Fools", "April 22, for the planet => Earth Day", "February 2, a rodent looks for its shadow => Groundhog Day", "May 5, beating the French at Puebla => Cinco de Mayo", "June 19, end of slavery in Texas => Juneteenth", "Fourth Thursday of November => Thanksgiving", "The big shopping day after Thanksgiving => Black Friday", "Online shopping on the Monday after => Cyber Monday", "First Monday of September in the U.S. => Labor Day", "Last Monday of May in the U.S. => Memorial Day", "November 11 => Veterans Day | Remembrance Day | Armistice Day", "December 26, in the UK and Canada => Boxing Day", "December 24 => Christmas Eve", "Third Monday of January, I have a dream => Martin Luther King Jr. Day | MLK Day | Martin Luther King Day", "Second Sunday of May => Mother's Day", "Third Sunday of June => Father's Day", "Eight nights of candles => Hanukkah", "Seven days of African American culture => Kwanzaa", "A month of fasting => Ramadan", "The feast after Ramadan => Eid | Eid al-Fitr", "Hindu festival of lights => Diwali", "Hindu festival of colored powder => Holi", "Jewish New Year => Rosh Hashanah", "Jewish day of atonement => Yom Kippur", "Jewish holiday with matzo => Passover", "Fat Tuesday in New Orleans => Mardi Gras", "Mexican day for remembering the dead => Day of the Dead | Dia de los Muertos | Dia de Muertos", "Chocolate eggs and a bunny => Easter", "Dragons and red envelopes => Chinese New Year | Lunar New Year", "May the Fourth be with you => Star Wars Day", "3.14 => Pi Day", "It comes once every four years, February 29 => Leap Day", "Seinfeld's holiday for the rest of us => Festivus",
        ],
    },
    {
        category: "holidays", prompt: "Fill in the missing word of the holiday song", kind: "blank",
        items: [
            "Jingle ____ => Bells", "Silent ____ => Night", "Deck the ____ => Halls", "Frosty the ____ => Snowman", "Rudolph the Red-Nosed ____ => Reindeer", "O Christmas ____ => Tree", "Joy to the ____ => World", "Santa Claus Is Comin' to ____ => Town", "White ____ => Christmas", "Let It ____ => Snow", "Winter ____ => Wonderland", "Rockin' Around the Christmas ____ => Tree", "Feliz ____ => Navidad", "The Little Drummer ____ => Boy", "I Saw Mommy Kissing Santa ____ => Claus", "Grandma Got Run Over by a ____ => Reindeer", "The Twelve Days of ____ => Christmas", "We Wish You a ____ Christmas => Merry", "All I Want for Christmas Is My Two Front ____ => Teeth", "Blue ____ (Elvis) => Christmas", "Baby, It's Cold ____ => Outside", "Here Comes Santa ____ => Claus", "You're a Mean One, Mr. ____ => Grinch", "Up on the ____ => Housetop | House top", "Away in a ____ => Manger", "I'll Be ____ for Christmas => Home", "Monster ____ => Mash", "Auld Lang ____ => Syne", "Santa ____ (Eartha Kitt) => Baby", "Carol of the ____ => Bells", "I Have a Little ____ (made it out of clay) => Dreidel", "Here Comes Peter ____ => Cottontail", "Happy ____ to You => Birthday", "Hark! The Herald ____ Sing => Angels", "It's Beginning to Look a Lot Like ____ => Christmas",
        ],
    },
    {
        category: "space", prompt: "What in space is this about?", kind: "clue",
        items: [
            "The red planet => Mars", "The biggest planet => Jupiter", "The planet with the famous rings => Saturn", "Closest planet to the sun => Mercury", "The hottest planet => Venus", "The planet that spins on its side => Uranus", "The windiest, farthest planet => Neptune", "It lost its planet status in 2006 => Pluto", "The galaxy we live in => Milky Way", "The biggest galaxy next door => Andromeda | Andromeda Galaxy", "First person on the moon => Neil Armstrong | Armstrong", "Second person on the moon => Buzz Aldrin | Aldrin", "First human in space => Yuri Gagarin | Gagarin", "First American woman in space => Sally Ride | Ride", "First dog in orbit => Laika", "First satellite, 1957 => Sputnik | Sputnik 1", "Mission that first landed people on the moon => Apollo 11", "Houston, we have a problem => Apollo 13", "Space shuttle that broke apart in 1986 => Challenger", "America's space agency => NASA", "Elon Musk's rocket company => SpaceX", "Jeff Bezos's rocket company => Blue Origin", "Telescope launched in 1990 => Hubble | Hubble Space Telescope", "The star closest to Earth after the sun => Proxima Centauri | Alpha Centauri", "The North Star => Polaris", "The brightest star at night, the Dog Star => Sirius", "Jupiter's giant storm => Great Red Spot | Red Spot", "Comet that returns every 76 years => Halley's Comet | Halley | Halleys comet", "Rocks between Mars and Jupiter => Asteroid belt | Asteroids", "Saturn's biggest moon => Titan", "Jupiter's biggest moon => Ganymede", "Jupiter's icy moon that may hide an ocean => Europa", "Jupiter's volcanic moon => Io", "The path of one thing around another => Orbit", "Astronaut's floating feeling => Weightlessness | Zero gravity | Microgravity", "How far light travels in a year => Light-year | Light year", "Seven stars shaped like a ladle => Big Dipper | The Big Dipper", "Constellation of a hunter with a belt => Orion", "Tiny, super dense dead star => Neutron star", "Space rock that hits the ground => Meteorite", "Scientist with the voice computer who studied black holes => Stephen Hawking | Hawking", "He first pointed a telescope at Jupiter's moons => Galileo | Galileo Galilei",
        ],
    },
    {
        category: "periodic-table", prompt: "Which element is this about?", kind: "clue",
        items: [
            "Makes party balloons float => Helium", "Bright signs in Las Vegas => Neon", "Olympic first place => Gold", "Olympic second place => Silver", "The wires in your walls => Copper", "In your bones and in milk => Calcium", "In bananas => Potassium", "In table salt, along with chlorine => Sodium", "Keeps swimming pools clean => Chlorine", "Old thermometers => Mercury", "Soda cans and foil => Aluminum | Aluminium", "Diamonds and pencil lead => Carbon", "Superman's home planet gas => Krypton", "Phone and car batteries, and a Nirvana song => Lithium", "Old pipes and old paint, poisonous => Lead", "Computer chips and a valley in California => Silicon", "Smells like rotten eggs => Sulfur | Sulphur", "Toothpaste ingredient => Fluorine | Fluoride", "Classic poison in old murder mysteries => Arsenic", "In your blood, and it rusts => Iron", "Bombs and nuclear power => Uranium", "The Fat Man bomb, named after a dwarf planet => Plutonium", "Strong, light metal for hips and bikes => Titanium", "Shiny coating on old car bumpers => Chromium", "Light bulb filament => Tungsten", "Marie Curie discovered it, glowed on watches => Radium", "Radioactive gas in basements => Radon", "The most common gas in air => Nitrogen", "You need it to breathe => Oxygen", "The lightest, burned the Hindenburg => Hydrogen", "On match boxes, glows => Phosphorus", "Brown stuff you put on a cut => Iodine", "Coats steel to stop rust, and in cold tablets => Zinc", "The Tin Man's metal => Tin", "Expensive metal, also a record after gold => Platinum", "Named after Albert => Einsteinium", "Named after Marie => Curium", "Named after Dmitri, who made the table => Mendelevium", "Melts in your hand => Gallium", "Strong magnets => Neodymium",
        ],
    },
    {
        category: "human-body", prompt: "Fill in the missing body part", kind: "blank",
        items: [
            "Give me a ____ (help me) => hand", "Keep an ____ on it => eye", "Pay an arm and a ____ => leg", "It's on the tip of my ____ => tongue", "Butterflies in my ____ => stomach", "Cold ____ before a wedding => feet", "A pain in the ____ => neck | butt", "Pulling my ____ => leg", "Give a cold ____ => shoulder", "I'm all ____ => ears", "Keep your ____ up => chin | head", "Fight tooth and ____ => nail", "Cross your ____ for luck => fingers", "Wear your ____ on your sleeve => heart", "The Tell-Tale ____ (Poe) => Heart", "Follow your ____ (gut or love) => heart | nose | gut", "Achilles' ____ => heel", "Rule of ____ => thumb", "Sweet ____ (loves candy) => tooth", "Head over ____ => heels", "Stiff upper ____ => lip", "By the skin of my ____ => teeth", "Get it off your ____ => chest", "Rub ____ with the stars => elbows | shoulders", "Turn the other ____ => cheek", "Kiss and make up, seal it with your ____ => lips", "Weak at the ____ => knees", "The bee's ____ => knees", "See ____ to eye => eye", "Lend me your ____ (Mark Antony) => ears",
        ],
    },
    { category: "quick-math", prompt: "Work it out", kind: "number", items: makeSums() },
];
