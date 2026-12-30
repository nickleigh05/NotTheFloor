// Extra rounds: a different kind of question for a category that already exists.
// This is why Video Games can show a photo, then emojis, then a clue.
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
    for (let a = 2; a <= 10; a++) {
        for (let b = a; b <= 10; b++) {
            items.push(b + " × " + a + " => " + a * b);
            if (a !== b) items.push(a * b + " ÷ " + a + " => " + b);
        }
    }
    for (let a = 11; a <= 35; a += 4) {
        for (let b = 4; b <= 10; b += 3) {
            items.push(a + " + " + b + " => " + (a + b));
            items.push((a + b) + " − " + b + " => " + a);
        }
    }
    for (let a = 5; a <= 50; a += 5) {
        items.push("Double " + a + " => " + a * 2);
        items.push("Half of " + a * 2 + " => " + a);
        items.push("10% of " + a * 10 + " => " + a);
    }
    return items;
}

export const extraRounds: ExtraRound[] = [

    // ======================================= Disney =======================================
    {
        category: "disney-animated", prompt: "Which Disney movie is this about?", kind: "clue",
        items: [
            "A girl loses her glass slipper at midnight => Cinderella", "A baby elephant learns to fly => Dumbo", "A wooden puppet wants to be a real boy => Pinocchio", "A young deer loses his mother => Bambi", "A mermaid trades her voice for legs => The Little Mermaid | Little Mermaid", "A girl falls in love with a cursed prince in a castle => Beauty and the Beast", "A lion cub grows up to be king => The Lion King | Lion King", "A street thief finds a genie in a lamp => Aladdin",
            "A sister with ice powers freezes the kingdom => Frozen", "A girl with very long hair lives in a tower => Tangled | Rapunzel", "A bunny becomes a police officer => Zootopia | Zootropolis", "A Colombian family lives in a magical house => Encanto", "A girl sails the ocean with a demigod => Moana", "A girl pretends to be a man and joins the army => Mulan", "A boy is raised in the jungle by a bear and a panther => The Jungle Book | Jungle Book", "A man is raised by gorillas => Tarzan",
            "Two dogs share a plate of spaghetti => Lady and the Tramp", "A rich woman steals puppies for a fur coat => 101 Dalmatians | One Hundred and One Dalmatians", "A girl falls down a rabbit hole => Alice in Wonderland", "A boy who never grows up lives in Neverland => Peter Pan", "A princess eats a poisoned apple => Snow White | Snow White and the Seven Dwarfs", "A princess pricks her finger on a spinning wheel => Sleeping Beauty", "A Hawaiian girl adopts a blue alien => Lilo & Stitch | Lilo and Stitch", "A video game bad guy wants to be good => Wreck-It Ralph",
            "A boy and his soft white robot fight crime => Big Hero 6", "A Greek hero has to prove he's a god => Hercules", "A bell ringer lives in a cathedral in Paris => The Hunchback of Notre Dame | Hunchback of Notre Dame", "A waitress kisses a prince and becomes a frog => The Princess and the Frog | Princess and the Frog", "A fox steals from the rich to give to the poor => Robin Hood",
        ],
    },
    {
        category: "pixar", prompt: "Name the Pixar character", kind: "clue",
        items: [
            "Toy cowboy with a snake in his boot => Woody", "Space ranger who says \"To infinity and beyond\" => Buzz Lightyear | Buzz", "Nervous green toy dinosaur => Rex", "Red-haired toy cowgirl => Jessie", "Toy with a face you can take apart => Mr. Potato Head | Potato Head", "Boy who owned Woody and Buzz => Andy", "Toy made from a plastic fork => Forky", "Toy dog with a spring for a belly => Slinky Dog | Slinky",
            "Clownfish with a small fin => Nemo", "Forgetful blue fish => Dory", "Nemo's worried father => Marlin", "Red race car, number 95 => Lightning McQueen | McQueen", "Rusty tow truck => Mater | Tow Mater", "Trash-compacting robot => WALL-E", "White robot WALL-E falls in love with => EVE | Eva", "Blue furry monster => Sulley | Sully | James P. Sullivan",
            "Green one-eyed monster => Mike Wazowski | Mike", "Little girl who calls Sulley \"Kitty\" => Boo", "Emotion who is yellow and happy => Joy", "Emotion who is blue => Sadness", "Emotion whose head catches fire => Anger", "Emotion who is green => Disgust", "Emotion who is purple and scared => Fear", "Pink elephant, Riley's imaginary friend => Bing Bong",
            "Rat who cooks in Paris => Remy", "Scottish princess with a bow and red curls => Merida", "Super strong dad in a red suit => Mr. Incredible | Bob Parr", "Mom who can stretch => Elastigirl | Mrs. Incredible | Helen Parr", "Super fast boy in The Incredibles => Dash", "Tiny lady who makes superhero suits: \"No capes!\" => Edna Mode | Edna", "Boy with a guitar in the Land of the Dead => Miguel", "Old man who ties balloons to his house => Carl | Carl Fredricksen",
            "Boy scout who joins the old man in Up => Russell",
        ],
    },
    {
        category: "disney-rides", prompt: "Which ride or place at a Disney park is this?", kind: "picture",
        items: [
            "Cinderella Castle | Cinderella | Cinderella's Castle | Castle @ Cinderella Castle", "Sleeping Beauty Castle | Sleeping Beauty | Castle @ Sleeping Beauty Castle", "Space Mountain @ Space Mountain (Disneyland)", "Big Thunder Mountain | Thunder Mountain | Big Thunder Mountain Railroad @ Big Thunder Mountain Railroad",
            "Splash Mountain @ Splash Mountain", "Haunted Mansion | The Haunted Mansion @ File:Haunted Mansion Exterior.JPG", "Teacups | Mad Tea Party | Tea Cups | Spinning teacups @ Mad Tea Party", "Monorail | Disney monorail | Train @ Walt Disney World Monorail System", "Matterhorn | Matterhorn Bobsleds @ Matterhorn Bobsleds",
            "Jungle Cruise @ Jungle Cruise", "Expedition Everest | Everest | Mount Everest @ Expedition Everest", "Spaceship Earth | Epcot | Epcot ball @ Spaceship Earth (Epcot)", "Tree of Life | The Tree of Life | Animal Kingdom @ The Tree of Life (Disney)", "Millennium Falcon | Smugglers Run | Star Wars | Galaxy's Edge @ Millennium Falcon: Smugglers Run",
            "Autopia | Race cars | Cars | Go-karts @ Autopia", "Radiator Springs | Cars Land | Radiator Springs Racers | Cars @ Radiator Springs Racers", "Seven Dwarfs Mine Train | Seven Dwarfs | Mine train | Roller coaster @ Seven Dwarfs Mine Train", "Riverboat | Steamboat | Mark Twain Riverboat | Mark Twain | Boat @ Mark Twain Riverboat",
            "Astro Orbiter | Astro Orbitor | Rockets | Rocket ride | Spaceships @ Astro Orbiter", "Ferris wheel | Pixar Pal-A-Round | Mickey's Fun Wheel @ Pixar Pal-A-Round",
        ],
    },
    {
        category: "disney-songs", prompt: "Which Disney movie is this song from?", kind: "clue",
        items: [
            "Let It Go => Frozen", "Hakuna Matata => The Lion King | Lion King", "Under the Sea => The Little Mermaid | Little Mermaid", "A Whole New World => Aladdin", "Be Our Guest => Beauty and the Beast", "We Don't Talk About Bruno => Encanto", "How Far I'll Go => Moana", "You've Got a Friend in Me => Toy Story",
            "Remember Me => Coco", "I'll Make a Man Out of You => Mulan", "The Bare Necessities => The Jungle Book | Jungle Book", "Bibbidi-Bobbidi-Boo => Cinderella", "When You Wish Upon a Star => Pinocchio", "Heigh-Ho => Snow White | Snow White and the Seven Dwarfs", "Colors of the Wind => Pocahontas", "Supercalifragilisticexpialidocious => Mary Poppins",
            "I See the Light => Tangled | Rapunzel", "Go the Distance => Hercules", "You'll Be in My Heart => Tarzan", "We're All in This Together => High School Musical", "You Can Fly! You Can Fly! => Peter Pan", "Almost There => The Princess and the Frog | Princess and the Frog", "Try Everything => Zootopia | Zootropolis", "Once Upon a Dream => Sleeping Beauty",
        ],
    },

    // ======================================= photos for other categories =======================================
    {
        category: "car-brands", prompt: "Which brand made this car?", kind: "picture",
        items: [
            "Ford @ Ford Mustang", "Ford @ Ford Model T", "Volkswagen | VW @ Volkswagen Beetle", "Volkswagen | VW @ Volkswagen Type 2", "Porsche @ Porsche 911", "Ferrari @ Ferrari F40", "Ferrari @ LaFerrari", "Lamborghini @ Lamborghini Countach", "Lamborghini @ Lamborghini Aventador", "Chevrolet | Chevy | Corvette @ Chevrolet Corvette", "Chevrolet | Chevy @ Chevrolet Camaro",
            "Tesla @ Tesla Cybertruck", "Tesla @ Tesla Model S", "Jeep @ Jeep Wrangler", "Mini | Mini Cooper | BMW @ Mini", "Smart | Smart car | Mercedes @ Smart Fortwo", "Fiat @ Fiat 500", "Rolls-Royce @ Rolls-Royce Phantom VIII", "DeLorean @ DMC DeLorean",
            "Toyota @ Toyota Prius", "Mercedes-Benz | Mercedes @ Mercedes-Benz 300 SL", "Mercedes-Benz | Mercedes @ Mercedes-Benz G-Class", "Hummer @ Hummer H2", "Dodge @ Dodge Viper", "Nissan @ Nissan GT-R", "Mazda @ Mazda MX-5", "Honda @ Honda Civic", "BMW @ BMW i8", "Land Rover | Range Rover @ Land Rover Defender", "Cadillac @ Cadillac Eldorado", "Volvo @ Volvo 240", "Audi @ Audi R8", "Bentley @ Bentley Continental GT",
        ],
    },
    {
        category: "human-body", prompt: "Which body part is this?", kind: "picture",
        items: [
            "Tooth | Teeth | Molar @ Human tooth", "Eye @ Human eye", "Ear @ Ear", "Brain @ Human brain", "Heart @ Heart", "Hand @ Hand", "Foot | Feet @ Foot", "Tongue @ Tongue", "Lips | Mouth @ Lip", "Nose @ Human nose", "Spine | Backbone | Vertebral column @ Vertebral column", "Rib cage | Ribs @ Rib cage", "Elbow @ Elbow", "Knee @ Knee", "Belly button | Navel @ Navel", "Eyebrow @ Eyebrow", "Eyelashes | Eyelash @ Eyelash", "Thumb @ Thumb", "Beard @ Beard", "Lungs | Lung @ Lung", "Stomach @ Stomach", "Freckles | Freckle @ Freckle",
        ],
    },
    {
        category: "mythology", prompt: "Which god, hero or creature is this?", kind: "picture",
        items: [
            "Medusa @ Medusa", "Zeus @ Zeus", "Poseidon | Neptune @ Poseidon", "Aphrodite | Venus @ Aphrodite", "Centaur @ Centaur", "Minotaur @ Minotaur", "Pegasus @ Pegasus", "Atlas @ Atlas (mythology)", "Sphinx @ Great Sphinx of Giza", "Anubis @ Anubis", "Thor @ Thor", "Odin @ Odin", "Cupid | Eros @ Cupid", "Buddha | The Buddha @ The Buddha", "Unicorn @ Unicorn", "Dragon @ Dragon", "Mermaid @ Mermaid", "Phoenix @ Phoenix (mythology)", "Kraken @ Kraken", "Gargoyle @ Gargoyle", "Werewolf @ Werewolf", "Robin Hood @ Robin Hood", "King Arthur | Arthur @ King Arthur", "Trojan Horse @ Trojan Horse", "Bigfoot | Sasquatch @ Bigfoot", "Loch Ness Monster | Nessie @ Loch Ness Monster",
        ],
    },
    {
        category: "video-games", prompt: "Name this console or gadget", kind: "picture",
        items: [
            "NES | Nintendo Entertainment System | Nintendo @ Nintendo Entertainment System", "Super Nintendo | SNES | Super Nintendo Entertainment System @ Super Nintendo Entertainment System", "Nintendo 64 | N64 @ Nintendo 64", "GameCube | Nintendo GameCube @ GameCube", "Wii | Nintendo Wii @ Wii", "Game Boy @ Game Boy", "Game Boy Advance | GBA @ Game Boy Advance", "Nintendo DS | DS @ Nintendo DS",
            "PlayStation | PS1 | PlayStation 1 @ PlayStation (console)", "PlayStation 2 | PS2 @ PlayStation 2", "PlayStation 5 | PS5 @ PlayStation 5", "PSP | PlayStation Portable @ PlayStation Portable", "Xbox | Original Xbox @ Xbox (console)", "Sega Genesis | Mega Drive | Genesis | Sega Mega Drive @ Sega Genesis", "Atari 2600 | Atari @ Atari 2600",
            "Kinect | Xbox Kinect @ Kinect", "Light gun | Zapper | NES Zapper @ NES Zapper", "Joystick @ Joystick", "Dance pad | Dance mat @ Dance pad", "Arcade machine | Arcade cabinet | Arcade game @ Arcade cabinet", "Tamagotchi @ Tamagotchi", "Oculus Rift | VR headset @ Oculus Rift",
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
        category: "science-class", prompt: "What is this?", kind: "picture",
        items: [
            "Microscope @ Optical microscope", "Telescope @ Telescope", "Test tube | Test tubes @ Test tube", "Bunsen burner @ Bunsen burner", "Petri dish @ Petri dish", "Magnet | Bar magnet | Horseshoe magnet @ Magnet", "Compass @ Compass", "Thermometer @ Thermometer", "DNA | Double helix @ DNA", "Atom @ Atom", "Fossil | Ammonite @ Fossil", "Volcano @ Volcano", "Prism @ Prism (optics)", "Lightning @ Lightning", "Periodic table @ Periodic table", "Scale | Balance | Weighing scale @ Balance scale", "Hourglass @ Hourglass", "Skeleton @ Skeleton", "Tadpole | Tadpoles @ Tadpole", "Cocoon | Chrysalis | Pupa @ Pupa", "Crystal | Quartz | Crystals @ Quartz", "Solar system @ Solar System", "Safety goggles | Goggles @ Goggles", "Bacteria @ Bacteria",
        ],
    },

    {
        category: "blast-from-the-past", prompt: "Which old thing is this?", kind: "picture",
        items: [
            "Typewriter @ Typewriter", "Rotary phone | Telephone | Phone @ Rotary dial", "Floppy disk @ Floppy disk", "Cassette | Cassette tape | Tape @ Cassette tape", "Gramophone | Phonograph | Record player @ Phonograph",
            "Phone booth | Telephone booth | Telephone box @ Telephone booth", "Polaroid camera | Polaroid | Instant camera @ Instant camera", "Pager | Beeper @ Pager", "Fax machine | Fax @ Fax", "Boombox | Ghetto blaster | Radio @ Boombox",
            "Oil lamp | Lantern | Lamp @ Oil lamp", "Quill | Feather pen | Feather @ Quill", "Abacus @ Abacus", "Sundial @ Sundial",
            "Spinning wheel @ Spinning wheel", "Hourglass @ Hourglass", "Pocket watch @ Pocket watch", "Overhead projector | Projector @ Overhead projector",
            "Stagecoach | Carriage | Wagon @ Stagecoach", "Steam train | Steam locomotive | Train @ Steam locomotive", "Butter churn | Churn @ Butter churn",
        ],
    },

    // ======================================= turned around =======================================
    { category: "world-capitals", prompt: "Which country has this capital?", kind: "clue", items: turnAround("world-capitals", { "United States": "USA | America | US", "United Kingdom": "UK | England | Great Britain", "Czech Republic": "Czechia", "Netherlands": "Holland", "Turkey": "Türkiye", "South Korea": "Korea", "United Arab Emirates": "UAE", "Democratic Republic of the Congo": "Congo | DRC", "Bosnia and Herzegovina": "Bosnia" }) },
    { category: "state-capitals", prompt: "Which state has this capital?", kind: "clue", items: turnAround("state-capitals") },
    { category: "sports-teams", prompt: "Which city, state or school does this team play for?", kind: "clue", items: turnAround("sports-teams", { "Golden State": "San Francisco", "New England": "Boston | Massachusetts", "Tampa Bay": "Tampa", "Minnesota": "Minneapolis", "Indiana": "Indianapolis", "Utah": "Salt Lake City", "Vegas": "Las Vegas", "Carolina": "Charlotte | Raleigh", "Tennessee": "Nashville", "Arizona": "Phoenix", "Texas": "Arlington | Dallas", "Colorado": "Denver", "Florida": "Miami" }) },
    { category: "secret-identities", prompt: "What is this hero's or villain's real name?", kind: "clue", items: turnAround("secret-identities", { "Logan / James Howlett": "Logan | James Howlett" }, ["Clown Prince of Crime", "Shuri"]) },
    { category: "famous-sidekicks", prompt: "Who is this character's famous partner?", kind: "clue", items: turnAround("famous-sidekicks", { "Woody": "Sheriff Woody", "Steve on Blue's Clues": "Steve", "Rocky the squirrel": "Rocky" }, ["Buzz Lightyear", "R2-D2", "Luke Skywalker", "Olaf's queen friend with ice powers", "Superman", "Homer Simpson", "Marlin", "Peanut butter", "Salt"]) },

    // ======================================= superheroes, games, anime, movies =======================================
    {
        category: "secret-identities", prompt: "Which hero or villain is this?", kind: "emoji",
        items: [
            "🕷️👨 => Spider-Man", "🦇👨 => Batman", "🐜👨 => Ant-Man", "🐱👩 => Catwoman", "🔨⚡ => Thor", "🐆⚫ => Black Panther", "⚡🏃‍♂️ => The Flash | Flash", "🔱🌊🐟 => Aquaman", "🐧☂️ => The Penguin | Penguin", "🃏😂 => The Joker | Joker", "🟢💍 => Green Lantern", "🟢🏹 => Green Arrow", "🟢💪😡 => The Hulk | Hulk", "🛡️⭐🇺🇸 => Captain America", "❤️🤖🚀 => Iron Man", "🔥💀🏍️ => Ghost Rider", "🧊🥶👨 => Mr. Freeze | Iceman", "🌿💋👩 => Poison Ivy", "❓🟢🎩 => The Riddler | Riddler", "🌳👶 => Groot | Baby Groot", "⚫🕷️👩 => Black Widow", "🏹👁️🦅 => Hawkeye", "🧲👴 => Magneto", "🔮🧙‍♂️🧣 => Doctor Strange | Dr Strange", "🐙👓🧪 => Doctor Octopus | Doc Ock",
        ],
    },
    {
        category: "video-games", prompt: "Which game or series is this?", kind: "emoji",
        items: [
            "🍄👨‍🔧🏰 => Super Mario | Mario | Super Mario Bros", "🟡👻👻 => Pac-Man", "🦔💨💍 => Sonic | Sonic the Hedgehog", "🐦😡🐷 => Angry Birds", "🍬💥 => Candy Crush", "⛏️🟫🐷💥 => Minecraft", "🦍🛢️🍌 => Donkey Kong", "🚗🍌🐢🏁 => Mario Kart", "🧟🌻🌱 => Plants vs. Zombies", "🐸🚗🛣️ => Frogger", "🏝️🦝🏠🎣 => Animal Crossing", "🚗⚽🚀 => Rocket League", "👾👾👾🔫 => Space Invaders", "🐍📱🍎 => Snake", "🚌🪂🏝️🔫 => Fortnite", "🚀🔪🤫 => Among Us", "🍓🔪🍉 => Fruit Ninja", "🐻🍕🌙😱 => Five Nights at Freddy's | FNAF", "🐦🟩🕹️ => Flappy Bird", "🦆🔫🐕 => Duck Hunt", "🥚⚡🔴⚪ => Pokémon", "👸💚🗡️🛡️ => The Legend of Zelda | Legend of Zelda | Zelda", "🎸🔴🟡🔵 => Guitar Hero", "🕺⬆️⬇️⬅️➡️ => Dance Dance Revolution | DDR",
        ],
    },
    {
        category: "video-games", prompt: "Which game, without vowels?", kind: "vowels",
        items: [
            "Minecraft", "Fortnite", "Tetris", "Super Mario", "Grand Theft Auto", "Call of Duty", "Red Dead Redemption", "The Legend of Zelda | Legend of Zelda | Zelda", "Animal Crossing", "Mortal Kombat", "Street Fighter", "Assassin's Creed", "Rocket League", "Candy Crush", "Angry Birds", "Donkey Kong", "Space Invaders", "God of War", "The Last of Us", "Guitar Hero", "Roblox", "The Sims",
        ],
    },
    {
        category: "anime", prompt: "Which anime or character, without vowels?", kind: "vowels",
        items: [
            "Naruto", "Dragon Ball", "One Piece", "Death Note", "Demon Slayer", "Sailor Moon", "Attack on Titan", "My Hero Academia", "Fullmetal Alchemist", "Cowboy Bebop", "Spirited Away", "Pokémon", "Pikachu", "Chainsaw Man", "Tokyo Ghoul", "Sword Art Online", "Jujutsu Kaisen", "Princess Mononoke", "My Neighbor Totoro", "Vegeta", "Hunter x Hunter", "One Punch Man", "Solo Leveling", "Digimon",
        ],
    },
    {
        category: "scary-movies", prompt: "Which scary movie is this?", kind: "emoji",
        items: [
            "🤡🎈🩸 => It", "🦈🏊‍♀️😱 => Jaws", "🔪🚿🏨 => Psycho", "🐦🐦😱 => The Birds | Birds", "📼📺👧 => The Ring | Ring", "🎃🔪😷 => Halloween", "🤫👂👽 => A Quiet Place | Quiet Place", "🙈🐦📦 => Bird Box", "👨‍🌾👽🌾 => Signs", "🪓🏨❄️👯‍♀️ => The Shining | Shining", "🏒😷🏕️ => Friday the 13th", "🐍✈️ => Snakes on a Plane", "🧛🌹🦇 => Dracula", "⚡🧟👨‍🔬 => Frankenstein", "🛏️😴🔪✋ => A Nightmare on Elm Street | Nightmare on Elm Street", "😁💀 => Smile", "🤖👧💃🔪 => M3GAN | Megan", "👻📞🔪 => Scream", "🩸👑👗🔥 => Carrie", "👽🥚🚀 => Alien",
        ],
    },
    {
        category: "scary-movies", prompt: "Which scary movie, without vowels?", kind: "vowels",
        items: [
            "Halloween", "The Exorcist", "The Shining", "Friday the 13th", "Get Out", "The Conjuring", "Annabelle", "Poltergeist", "Paranormal Activity", "The Blair Witch Project", "Final Destination", "Child's Play", "Rosemary's Baby", "The Silence of the Lambs | Silence of the Lambs", "The Texas Chainsaw Massacre | Texas Chainsaw Massacre", "Pet Sematary", "Gremlins", "Beetlejuice", "The Lost Boys", "Dracula",
        ],
    },
    {
        category: "popular-books", prompt: "Who wrote this?", kind: "clue",
        items: [
            "Harry Potter => J.K. Rowling | Rowling", "The Hobbit => J.R.R. Tolkien | Tolkien", "The Chronicles of Narnia => C.S. Lewis | Lewis", "Matilda => Roald Dahl | Dahl", "The Cat in the Hat => Dr. Seuss | Doctor Seuss", "Romeo and Juliet => William Shakespeare | Shakespeare", "Pride and Prejudice => Jane Austen | Austen", "Oliver Twist => Charles Dickens | Dickens", "1984 => George Orwell | Orwell", "The Great Gatsby => F. Scott Fitzgerald | Fitzgerald", "The Old Man and the Sea => Ernest Hemingway | Hemingway", "To Kill a Mockingbird => Harper Lee", "The Catcher in the Rye => J.D. Salinger | Salinger", "Frankenstein => Mary Shelley | Shelley", "The Raven => Edgar Allan Poe | Poe", "Tom Sawyer => Mark Twain | Twain", "It => Stephen King | King", "The Da Vinci Code => Dan Brown | Brown", "The Hunger Games => Suzanne Collins | Collins",
            "Twilight => Stephenie Meyer | Meyer", "A Game of Thrones => George R.R. Martin | Martin", "Murder on the Orient Express => Agatha Christie | Christie", "Sherlock Holmes => Arthur Conan Doyle | Conan Doyle | Doyle", "The Fault in Our Stars => John Green | Green", "Percy Jackson => Rick Riordan | Riordan", "Winnie-the-Pooh => A.A. Milne | Milne", "The Very Hungry Caterpillar => Eric Carle | Carle", "Charlotte's Web => E.B. White | White", "Goosebumps => R.L. Stine | Stine", "Becoming => Michelle Obama", "It Ends with Us => Colleen Hoover | Hoover",
        ],
    },

    // ======================================= clues for photo categories and school subjects =======================================
    {
        category: "presidents", prompt: "Which president is this about?", kind: "clue",
        items: [
            "First president => George Washington | Washington", "Freed the slaves with the Emancipation Proclamation => Abraham Lincoln | Lincoln", "Wrote most of the Declaration of Independence => Thomas Jefferson | Jefferson", "Shot in Dallas in 1963 => John F. Kennedy | JFK | Kennedy | John Kennedy", "Resigned after Watergate => Richard Nixon | Nixon", "First Black president => Barack Obama | Obama", "The only one elected four times => Franklin D. Roosevelt | FDR | Franklin Roosevelt | Roosevelt", "The teddy bear is named after him => Theodore Roosevelt | Teddy Roosevelt | Roosevelt", "He was a peanut farmer => Jimmy Carter | Carter", "He was a Hollywood actor => Ronald Reagan | Reagan", "Host of The Apprentice => Donald Trump | Trump", "The heaviest president => William Howard Taft | Taft", "Shot at Ford's Theatre => Abraham Lincoln | Lincoln", "He played saxophone on TV => Bill Clinton | Clinton", "Led the Allies on D-Day as a general => Dwight D. Eisenhower | Eisenhower | Ike | Dwight Eisenhower", "Won the Civil War as a Union general => Ulysses S. Grant | Grant | Ulysses Grant", "On the 20 dollar bill => Andrew Jackson | Jackson", "On the 1 dollar bill => George Washington | Washington", "On the 5 dollar bill => Abraham Lincoln | Lincoln", "On the dime => Franklin D. Roosevelt | FDR | Franklin Roosevelt | Roosevelt", "On the half dollar => John F. Kennedy | JFK | Kennedy",
            "Father of the Constitution, only 5 foot 4 => James Madison | Madison", "Ordered the atomic bombs dropped on Japan => Harry S. Truman | Truman | Harry Truman", "President during World War I => Woodrow Wilson | Wilson", "Took over after Nixon resigned => Gerald Ford | Ford", "Took over after Kennedy was shot => Lyndon B. Johnson | LBJ | Johnson | Lyndon Johnson", "President on September 11, 2001 => George W. Bush | Bush | George Bush", "Oldest when he left office, at 82 => Joe Biden | Biden", "First with two terms that weren't in a row => Grover Cleveland | Cleveland", "First to live in the White House => John Adams | Adams", "The first to be impeached, after Lincoln => Andrew Johnson | Johnson", "Ask not what your country can do for you => John F. Kennedy | JFK | Kennedy", "Yes we can => Barack Obama | Obama", "I am not a crook => Richard Nixon | Nixon", "Read my lips: no new taxes => George H. W. Bush | Bush | George Bush",
        ],
    },
    {
        category: "holidays", prompt: "Which holiday or special day is this?", kind: "clue",
        items: [
            "February 14 => Valentine's Day | Valentines", "October 31 => Halloween", "December 25 => Christmas | Christmas Day", "December 31 => New Year's Eve", "January 1 => New Year's Day | New Years", "July 4 in the U.S. => Independence Day | Fourth of July | 4th of July", "March 17 => Saint Patrick's Day | St Patrick's Day | St Patricks", "April 1 => April Fools' Day | April Fools", "April 22, for the planet => Earth Day", "February 2, a rodent looks for its shadow => Groundhog Day", "May 5, beating the French at Puebla => Cinco de Mayo", "Fourth Thursday of November => Thanksgiving", "The big shopping day after Thanksgiving => Black Friday", "Online shopping on the Monday after => Cyber Monday", "First Monday of September in the U.S. => Labor Day", "Last Monday of May in the U.S. => Memorial Day", "November 11 => Veterans Day | Remembrance Day | Armistice Day", "December 24 => Christmas Eve", "Third Monday of January, I have a dream => Martin Luther King Jr. Day | MLK Day | Martin Luther King Day", "Second Sunday of May => Mother's Day", "Third Sunday of June => Father's Day", "Eight nights of candles => Hanukkah", "Fat Tuesday in New Orleans => Mardi Gras", "Mexican day for remembering the dead => Day of the Dead | Dia de los Muertos | Dia de Muertos", "Chocolate eggs and a bunny => Easter", "Dragons and red envelopes => Chinese New Year | Lunar New Year", "May the Fourth be with you => Star Wars Day", "3.14 => Pi Day", "It comes once every four years, February 29 => Leap Day",
        ],
    },
    {
        category: "holidays", prompt: "Fill in the missing word of the holiday song", kind: "blank",
        items: [
            "Jingle ____ => Bells", "Silent ____ => Night", "Deck the ____ => Halls", "Frosty the ____ => Snowman", "Rudolph the Red-Nosed ____ => Reindeer", "O Christmas ____ => Tree", "Joy to the ____ => World", "Santa Claus Is Comin' to ____ => Town", "White ____ => Christmas", "Let It ____ => Snow", "Winter ____ => Wonderland", "Rockin' Around the Christmas ____ => Tree", "Feliz ____ => Navidad", "The Little Drummer ____ => Boy", "I Saw Mommy Kissing Santa ____ => Claus", "Grandma Got Run Over by a ____ => Reindeer", "The Twelve Days of ____ => Christmas", "We Wish You a ____ Christmas => Merry", "All I Want for Christmas Is My Two Front ____ => Teeth", "Baby, It's Cold ____ => Outside", "Here Comes Santa ____ => Claus", "You're a Mean One, Mr. ____ => Grinch", "Away in a ____ => Manger", "I'll Be ____ for Christmas => Home", "Monster ____ => Mash", "Carol of the ____ => Bells", "Happy ____ to You => Birthday", "Hark! The Herald ____ Sing => Angels", "It's Beginning to Look a Lot Like ____ => Christmas",
        ],
    },
    {
        category: "space", prompt: "What in space is this about?", kind: "clue",
        items: [
            "The red planet => Mars", "The biggest planet => Jupiter", "The planet with the famous rings => Saturn", "Closest planet to the sun => Mercury", "The hottest planet => Venus", "The windiest, farthest planet => Neptune", "It lost its planet status in 2006 => Pluto", "The galaxy we live in => Milky Way", "First person on the moon => Neil Armstrong | Armstrong", "Second person on the moon => Buzz Aldrin | Aldrin", "First satellite, 1957 => Sputnik | Sputnik 1", "Mission that first landed people on the moon => Apollo 11", "Houston, we have a problem => Apollo 13", "America's space agency => NASA", "Elon Musk's rocket company => SpaceX", "Telescope launched in 1990 => Hubble | Hubble Space Telescope", "The North Star => Polaris", "Comet that returns every 76 years => Halley's Comet | Halley | Halleys comet", "Rocks between Mars and Jupiter => Asteroid belt | Asteroids", "The path of one thing around another => Orbit", "Astronaut's floating feeling => Weightlessness | Zero gravity | Microgravity", "How far light travels in a year => Light-year | Light year", "Seven stars shaped like a ladle => Big Dipper | The Big Dipper", "Constellation of a hunter with a belt => Orion", "Space rock that hits the ground => Meteorite", "Scientist with the voice computer who studied black holes => Stephen Hawking | Hawking",
        ],
    },
    {
        category: "periodic-table", prompt: "Which element is this about?", kind: "clue",
        items: [
            "Makes party balloons float => Helium", "Bright signs in Las Vegas => Neon", "Olympic first place => Gold", "Olympic second place => Silver", "The wires in your walls => Copper", "In your bones and in milk => Calcium", "In bananas => Potassium", "In table salt, along with chlorine => Sodium", "Keeps swimming pools clean => Chlorine", "Old thermometers => Mercury", "Soda cans and foil => Aluminum | Aluminium", "Diamonds and pencil lead => Carbon", "Superman's home planet gas => Krypton", "Phone and car batteries, and a Nirvana song => Lithium", "Old pipes and old paint, poisonous => Lead", "Computer chips and a valley in California => Silicon", "Smells like rotten eggs => Sulfur | Sulphur", "Toothpaste ingredient => Fluorine | Fluoride", "In your blood, and it rusts => Iron", "Bombs and nuclear power => Uranium", "Strong, light metal for hips and bikes => Titanium", "The most common gas in air => Nitrogen", "You need it to breathe => Oxygen", "The lightest, burned the Hindenburg => Hydrogen", "The Tin Man's metal => Tin", "Expensive metal, also a record after gold => Platinum",
        ],
    },
    {
        category: "human-body", prompt: "Fill in the missing body part", kind: "blank",
        items: [
            "Give me a ____ (help me) => hand", "Keep an ____ on it => eye", "Pay an arm and a ____ => leg", "It's on the tip of my ____ => tongue", "Butterflies in my ____ => stomach", "Cold ____ before a wedding => feet", "A pain in the ____ => neck | butt", "Pulling my ____ => leg", "Give a cold ____ => shoulder", "I'm all ____ => ears", "Keep your ____ up => chin | head", "Fight tooth and ____ => nail", "Cross your ____ for luck => fingers", "Wear your ____ on your sleeve => heart", "Follow your ____ (gut or love) => heart | nose | gut", "Achilles' ____ => heel", "Rule of ____ => thumb", "Sweet ____ (loves candy) => tooth", "Head over ____ => heels", "By the skin of my ____ => teeth", "Get it off your ____ => chest", "Turn the other ____ => cheek", "Weak at the ____ => knees", "The bee's ____ => knees", "See ____ to eye => eye",
        ],
    },
    { category: "quick-math", prompt: "Work it out", kind: "number", items: makeSums() },
    {
        category: "us-states", prompt: "Which state is red on the map?", kind: "picture",
        items: [
            "Alaska @ File:Alaska in United States.svg", "Arizona @ File:Arizona in United States.svg", "California @ File:California in United States.svg", "Colorado @ File:Colorado in United States.svg",
            "Florida @ File:Florida in United States.svg", "Georgia @ File:Georgia in United States.svg", "Hawaii @ File:Hawaii in United States.svg", "Idaho @ File:Idaho in United States.svg", "Illinois @ File:Illinois in United States.svg",
            "Kansas @ File:Kansas in United States.svg", "Louisiana @ File:Louisiana in United States.svg", "Maine @ File:Maine in United States.svg", "Michigan @ File:Michigan in United States.svg",
            "Montana @ File:Montana in United States.svg", "Nevada @ File:Nevada in United States.svg",
            "New Mexico @ File:New Mexico in United States.svg", "New York @ File:New York in United States.svg", "Ohio @ File:Ohio in United States.svg", "Oklahoma @ File:Oklahoma in United States.svg",
            "Oregon @ File:Oregon in United States.svg", "Pennsylvania @ File:Pennsylvania in United States.svg", "Tennessee @ File:Tennessee in United States.svg", "Texas @ File:Texas in United States.svg",
            "Utah @ File:Utah in United States.svg", "Virginia @ File:Virginia in United States.svg", "Washington @ File:Washington in United States.svg", "Wisconsin @ File:Wisconsin in United States.svg",
        ],
    },

    // ======================================= fantasy =======================================
    {
        category: "lord-of-the-rings", prompt: "Fill in the missing word", kind: "blank",
        items: [
            "One ____ to rule them all => Ring", "You shall not ____! => Pass", "My ____ (Gollum) => Precious", "One does not simply walk into ____ => Mordor",
            "Fool of a ____! (Gandalf to Pippin) => Took", "Boil 'em, mash 'em, stick 'em in a ____ => Stew", "What about second ____? (Pippin) => Breakfast", "Fly, you ____! (Gandalf) => Fools",
            "They're taking the hobbits to ____! => Isengard", "The Fellowship of the ____ => Ring", "The Two ____ => Towers", "The Return of the ____ => King",
            "I can't carry it for you, but I can carry ____! (Sam) => You", "You have my sword. And you have my bow. And my ____! => Axe | Ax", "A wizard is never ____ => Late", "Keep it secret, keep it ____ => Safe",
            "The ____ of Mordor sees everything (it's on fire) => Eye", "My friends, you ____ to no one => Bow", "Mount ____ => Doom", "Helm's ____ => Deep",
            "Po-ta-____ (Sam explains food) => Toes | Potatoes", "I am no ____! (Éowyn) => Man", "Gandalf the ____, before he became the White => Grey | Gray", "Middle-____ => Earth",
            "Legolas and Gimli count their ____ in battle => Kills",
        ],
    },
    {
        category: "the-hobbit", prompt: "Fill in the missing word", kind: "blank",
        items: [
            "In a hole in the ground there lived a ____ => Hobbit", "An Unexpected ____ => Journey", "The Desolation of ____ => Smaug", "The Battle of the Five ____ => Armies",
            "There and Back ____ => Again", "The Lonely ____ => Mountain", "The Misty ____ => Mountains", "Bag ____ => End",
            "Thorin Oaken____ => Shield", "What have I got in my ____? => Pocket", "Riddles in the ____ => Dark", "I'm going on an ____! => Adventure",
            "Bilbo ____ => Baggins", "Bard the ____ => Bowman", "Lake-____, the place on the water => Town",
            "Gandalf the ____ => Grey | Gray", "Good ____! (Bilbo to Gandalf at the door) => Morning", "I am ____. I am death! (the dragon) => Fire", "Bilbo is hired as a ____ => Burglar",
            "Out of the frying pan, into the ____ => Fire", "Bilbo forgot his pocket ____ => Handkerchief | Hanky", "The black ____ that kills the dragon => Arrow",
        ],
    },
];
