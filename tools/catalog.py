"""Editorial catalog for One Swap (development tool only).

This file holds ONLY editorial choices: which entities appear, how
recognisable they are (tier), how they are labelled, and how each question is
worded. It contains no numeric facts. Every value is fetched from the cited
source by collect_data.py.

List conventions
  'Name'            tier A (instantly recognisable to a general audience)
  '*Name'           tier B (familiar to many, not all)
  'Label=Source key'  display label differs from the source's title or key
"""

CATEGORIES = [
    ('world', 'World'), ('america', 'America'), ('movies', 'Movies'), ('food', 'Food'),
    ('sports', 'Sports'), ('celebs', 'Celebrities'), ('money', 'Money'), ('history', 'History'),
    ('landmarks', 'Landmarks'), ('animals', 'Animals'),
]

# ---------- WORLD: World Bank ISO3 codes ----------
COUNTRIES = [
    'United States=USA', 'China=CHN', 'India=IND', 'Brazil=BRA', 'Russia=RUS', 'Japan=JPN', 'Mexico=MEX',
    'Germany=DEU', 'United Kingdom=GBR', 'France=FRA', 'Italy=ITA', 'Canada=CAN', 'Australia=AUS',
    'Spain=ESP', 'South Korea=KOR', 'Egypt=EGY', 'Nigeria=NGA', 'Argentina=ARG', 'South Africa=ZAF',
    'Turkey=TUR', 'Indonesia=IDN', 'Saudi Arabia=SAU', 'Pakistan=PAK', 'Vietnam=VNM', 'Thailand=THA',
    'Philippines=PHL', 'Iran=IRN', 'Colombia=COL', 'Poland=POL', 'Ukraine=UKR', 'Sweden=SWE',
    'Norway=NOR', 'Netherlands=NLD', 'Greece=GRC', 'Portugal=PRT', 'Switzerland=CHE', 'Ireland=IRL',
    'Israel=ISR', 'New Zealand=NZL', 'Kenya=KEN', 'Cuba=CUB', 'Peru=PER', 'Chile=CHL', 'Jamaica=JAM',
    'Iceland=ISL',
    '*Ethiopia=ETH', '*Morocco=MAR', '*Belgium=BEL', '*Austria=AUT', '*Denmark=DNK', '*Finland=FIN',
    '*Singapore=SGP', '*United Arab Emirates=ARE', '*Qatar=QAT', '*Venezuela=VEN', '*Iraq=IRQ',
    '*Afghanistan=AFG', '*Bangladesh=BGD', '*Malaysia=MYS', '*Ghana=GHA', '*Hungary=HUN',
    '*Czech Republic=CZE', '*Romania=ROU', '*Kazakhstan=KAZ', '*Algeria=DZA', '*Ecuador=ECU',
    '*Dominican Republic=DOM', '*Costa Rica=CRI', '*Mongolia=MNG', '*Nepal=NPL',
]

# ---------- AMERICA ----------
STATES = [
    'California', 'Texas', 'Florida', 'New York', 'Illinois', 'Pennsylvania', 'Ohio', 'Georgia',
    'Michigan', 'North Carolina', 'New Jersey', 'Virginia', 'Washington', 'Arizona', 'Massachusetts',
    'Tennessee', 'Colorado', 'Nevada', 'Louisiana', 'Oregon', 'Alaska', 'Hawaii', 'Utah', 'Kentucky',
    'Alabama', 'Minnesota', 'Missouri', 'Oklahoma', 'Kansas', 'Iowa', 'Mississippi', 'Indiana',
    'Wisconsin', 'Maryland', 'South Carolina', 'Maine', 'Vermont', 'Montana', 'Wyoming', 'Idaho',
    'New Mexico', 'Nebraska', 'Arkansas', 'Connecticut', 'West Virginia',
    '*Rhode Island', '*Delaware', '*New Hampshire', '*North Dakota', '*South Dakota',
]

CITIES = [  # 'Label=Municipality|ST' as written in the Wikipedia table
    'New York=New York|NY', 'Los Angeles=Los Angeles|CA', 'Chicago=Chicago|IL', 'Houston=Houston|TX',
    'Phoenix=Phoenix|AZ', 'Philadelphia=Philadelphia|PA', 'San Antonio=San Antonio|TX',
    'San Diego=San Diego|CA', 'Dallas=Dallas|TX', 'Austin=Austin|TX', 'San Francisco=San Francisco|CA',
    'Seattle=Seattle|WA', 'Denver=Denver|CO', 'Washington, D.C.=Washington|DC', 'Nashville=Nashville|TN',
    'Boston=Boston|MA', 'Las Vegas=Las Vegas|NV', 'Detroit=Detroit|MI', 'Atlanta=Atlanta|GA',
    'Miami=Miami|FL', 'New Orleans=New Orleans|LA', 'Portland, Oregon=Portland|OR',
    'Baltimore=Baltimore|MD', 'Memphis=Memphis|TN', 'Milwaukee=Milwaukee|WI', 'Minneapolis=Minneapolis|MN',
    'Cleveland=Cleveland|OH', 'Pittsburgh=Pittsburgh|PA', 'St. Louis=St. Louis|MO', 'Orlando=Orlando|FL',
    'Tampa=Tampa|FL', 'Kansas City, Missouri=Kansas City|MO', 'Salt Lake City=Salt Lake City|UT',
    'Sacramento=Sacramento|CA', 'Columbus, Ohio=Columbus|OH', 'Indianapolis=Indianapolis|IN',
    'Charlotte=Charlotte|NC', 'Jacksonville=Jacksonville|FL', 'San Jose=San Jose|CA',
    'Oklahoma City=Oklahoma City|OK', 'Louisville=Louisville|KY', 'Cincinnati=Cincinnati|OH',
    'Buffalo=Buffalo|NY', 'Anchorage=Anchorage|AK',
    '*Fort Worth=Fort Worth|TX', '*El Paso=El Paso|TX', '*Albuquerque=Albuquerque|NM', '*Tucson=Tucson|AZ',
    '*Fresno=Fresno|CA', '*Omaha=Omaha|NE', '*Raleigh=Raleigh|NC', '*Oakland=Oakland|CA',
    '*Honolulu=Urban Honolulu|HI', '*Boise=Boise|ID', '*Richmond, Virginia=Richmond|VA',
    '*Des Moines=Des Moines|IA', '*Birmingham, Alabama=Birmingham|AL', '*Spokane=Spokane|WA',
]

# ---------- MOVIES ----------
FILMS = [  # Wikipedia article titles; labels drop the disambiguation
    'Titanic=Titanic (1997 film)', 'Avatar=Avatar (2009 film)', 'The Godfather', 'Star Wars (1977)=Star Wars (film)',
    'Jaws=Jaws (film)', 'E.T. the Extra-Terrestrial', 'Jurassic Park=Jurassic Park (film)',
    'The Lion King (1994)=The Lion King', 'Toy Story', 'Forrest Gump', 'The Dark Knight', 'Inception',
    'Frozen=Frozen (2013 film)', 'Shrek', 'Finding Nemo', 'Home Alone', 'Back to the Future',
    'Rocky', 'Gone with the Wind=Gone with the Wind (film)', 'The Wizard of Oz=The Wizard of Oz (1939 film)',
    'Casablanca=Casablanca (film)', 'Psycho=Psycho (1960 film)', 'Pulp Fiction', 'The Matrix',
    'Gladiator=Gladiator (2000 film)', 'The Return of the King=The Lord of the Rings: The Return of the King',
    "Harry Potter and the Sorcerer's Stone=Harry Potter and the Philosopher's Stone (film)",
    'Avengers: Endgame', 'Barbie=Barbie (film)', 'Oppenheimer=Oppenheimer (film)', 'Top Gun',
    'Top Gun: Maverick', 'Ghostbusters=Ghostbusters (1984 film)', 'Grease=Grease (film)',
    'The Sound of Music=The Sound of Music (film)', 'Mary Poppins=Mary Poppins (film)',
    'Snow White and the Seven Dwarfs=Snow White and the Seven Dwarfs (1937 film)',
    'Raiders of the Lost Ark', 'The Shawshank Redemption', "Schindler's List", 'Saving Private Ryan',
    'Up=Up (2009 film)', 'Coco=Coco (2017 film)', 'Black Panther=Black Panther (film)',
    'The Silence of the Lambs=The Silence of the Lambs (film)', 'Mean Girls', 'The Exorcist',
    'Pretty Woman', 'Men in Black=Men in Black (1997 film)', 'Independence Day=Independence Day (1996 film)',
    'Spider-Man (2002)=Spider-Man (2002 film)', 'Iron Man=Iron Man (2008 film)', 'The Incredibles',
    'Beauty and the Beast (1991)=Beauty and the Beast (1991 film)', 'Aladdin (1992)=Aladdin (1992 Disney film)',
    'Star Wars: The Force Awakens', 'Interstellar=Interstellar (film)', 'Joker=Joker (2019 film)',
    'Inside Out=Inside Out (2015 film)', 'Moana=Moana (2016 film)', 'Wicked=Wicked (film)',
    'The Little Mermaid (1989)=The Little Mermaid (1989 film)', 'Dirty Dancing', 'Rain Man',
    'Pirates of the Caribbean=Pirates of the Caribbean: The Curse of the Black Pearl',
    'The Princess Bride=The Princess Bride (film)', 'Ferris Bueller\'s Day Off', 'The Breakfast Club',
    '*Ben-Hur (1959)=Ben-Hur (1959 film)', '*Lawrence of Arabia=Lawrence of Arabia (film)',
    '*2001: A Space Odyssey=2001: A Space Odyssey (film)', '*Taxi Driver', '*Dune (2021)=Dune (2021 film)',
    '*Citizen Kane', '*Goodfellas', '*Fight Club', '*The Terminator', '*Alien=Alien (film)',
]

GROSSING_TIER_B = ['Ne Zha', 'The Battle at Lake Changjin', 'Wolf Warrior', 'Hi, Mom', 'Detective Chinatown',
                   'Furious 7', 'The Fate of the Furious', 'Minions', 'Skyfall', 'Transformers',
                   'Captain Marvel', 'Aquaman', 'The Dark Knight Rises', 'Beauty and the Beast (2017)',
                   'Moana 2', 'Despicable Me', 'Jurassic World: Fallen Kingdom', 'Jurassic World Dominion',
                   'Rogue One', 'Iron Man 3', 'Captain America: Civil War', 'Toy Story 3', 'Zootopia',
                   'Pirates', 'Harry Potter and the Deathly Hallows', 'Spider-Man: Far From Home',
                   'Alice in Wonderland', 'Transformers', 'Lilo & Stitch', 'Inside Out 2']

# ---------- FOOD: USDA FoodData Central SR Legacy (label, description, portion regex) ----------
FAST_FOOD = [
    ("Big Mac", "McDONALD'S, BIG MAC", r'^1 item'),
    ("McDonald's Cheeseburger", "McDONALD'S, Cheeseburger", r'^1 item'),
    ("McDonald's Hamburger", "McDONALD'S, Hamburger", r'sandwich'),
    ("Quarter Pounder with Cheese", "McDONALD'S, QUARTER POUNDER with Cheese", r'^1 item'),
    ("McChicken", "McDONALD'S, McCHICKEN Sandwich", r'sandwich'),
    ("Filet-O-Fish", "McDONALD'S, FILET-O-FISH", r'sandwich'),
    ("10-piece Chicken McNuggets", "McDONALD'S, Chicken McNUGGETS", r'^10 pieces'),
    ("McDonald's medium fries", "McDONALD'S, french fries", r'medium'),
    ("Egg McMuffin", "McDONALD'S, Egg McMUFFIN", r'sandwich'),
    ("McDonald's hash brown", "McDONALD'S, Hash Brown", r'patty'),
    ("Oreo McFlurry (regular)", "McDONALD'S, McFLURRY with OREO cookies", r'regular'),
    ("Hot fudge sundae", "McDONALD'S, Hot Fudge Sundae", r'item'),
    ("Whopper with cheese", "BURGER KING, WHOPPER, with cheese", r'item'),
    ("Burger King medium fries", "BURGER KING, french fries", r'medium'),
    ("*Burger King medium onion rings", "BURGER KING, Onion Rings", r'medium'),
    ("Small Wendy's Frosty", "WENDY'S, Frosty Dairy Dessert", r'small'),
    ("*Wendy's Dave's Single", "WENDY'S, DAVE'S Hot 'N Juicy 1/4 LB, single", r'.'),
    ("Taco Bell crunchy taco", "TACO BELL, Original Taco with beef, cheese and lettuce", r'taco'),
    ("Taco Bell bean burrito", "TACO BELL, Bean Burrito", r'burrito'),
    ("*Taco Bell Nachos Supreme", "TACO BELL, Nachos Supreme", r'serving'),
    ("KFC Original Recipe breast", "KFC, Fried Chicken, ORIGINAL RECIPE, Breast, meat and skin with breading", r'with skin'),
    ("Pizza Hut pepperoni pan pizza slice", 'PIZZA HUT 14" Pepperoni Pizza, Pan Crust', r'slice'),
    ("Domino's pepperoni pizza slice", 'DOMINO\'S 14" Pepperoni Pizza, Classic Hand-Tossed Crust', r'slice'),
    ("Subway 6-inch turkey sub", "SUBWAY, turkey breast sub on white bread with lettuce and tomato", r'6 inch'),
    ("*Burger King small vanilla shake", "BURGER KING, Vanilla Shake", r'small'),
]

CAFFEINE = [
    ("Cup of brewed coffee (8 fl oz)", "Beverages, coffee, brewed, prepared with tap water", r'8 fl oz'),
    ("Espresso shot (1 fl oz)", "Beverages, coffee, brewed, espresso, restaurant-prepared", r'^1 fl oz'),
    ("Cup of black tea (8 fl oz)", "Beverages, tea, black, brewed, prepared with tap water", r'8 fl oz'),
    ("Can of cola (12 fl oz)", "Beverages, carbonated, cola, regular", r'can or bottle \(12'),
    ("Can of Red Bull (8.4 fl oz)", "Beverages, Energy drink, RED BULL", r'8.4'),
    ("*Can of Rockstar (16 fl oz)", "Beverages, Energy drink, ROCKSTAR", r'^1 can'),
    ("Cup of instant coffee (6 fl oz)", "Beverages, coffee, instant, regular, prepared with water", r'6 fl oz'),
    ("*Dark chocolate (1 oz)", "Chocolate, dark, 70-85% cacao solids", r'^1 oz'),
    ("Large fast-food cola (32 fl oz)", "Beverages, carbonated, cola, regular", r'large \(32'),
    ("*Mug of decaf coffee (8 fl oz)", "Beverages, coffee, brewed, prepared with tap water, decaffeinated", r'8 fl oz'),
    ("*Snickers bar (2 oz)", "Candies, MARS SNACKFOOD US, SNICKERS Bar", r'bar \(2 oz\)'),
    ("Medium fast-food cola (22 fl oz)", "Beverages, carbonated, cola, regular", r'medium \(22'),
]

SUGAR = [
    ("Can of cola (12 fl oz)", "Beverages, carbonated, cola, regular", r'can or bottle \(12'),
    ("Can of Red Bull (8.4 fl oz)", "Beverages, Energy drink, RED BULL", r'8.4'),
    ("Glass of orange juice (1 cup)", "Orange juice, raw (Includes foods for USDA's Food Distribution Program)", r'^1 cup'),
    ("Glass of apple juice (1 cup)", "Apple juice, canned or bottled, unsweetened, with added ascorbic acid", r'^1 cup'),
    ("Glass of chocolate milk (1 cup)", "Milk, chocolate, fluid, commercial, whole, with added vitamin A and vitamin D", r'^1 cup'),
    ("Snickers bar (2 oz)", "Candies, MARS SNACKFOOD US, SNICKERS Bar", r'bar \(2 oz\)'),
    ("Vanilla ice cream (1/2 cup)", "Ice creams, vanilla", r'1/2 cup'),
    ("Oreo McFlurry (regular)", "McDONALD'S, McFLURRY with OREO cookies", r'regular'),
    ("McDonald's hot fudge sundae", "McDONALD'S, Hot Fudge Sundae", r'item'),
    ("Medium banana", "Bananas, raw", r'medium'),
    ("Medium apple", "Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)", r'medium'),
    ("*Tablespoon of honey", "Honey", r'tbsp'),
    ("*Can of root beer (12 fl oz)", "Beverages, carbonated, root beer", r'\(12 fl oz\)'),
    ("*Large cola, fast-food (32 fl oz)", "Beverages, carbonated, cola, regular", r'large \(32'),
    ("*Burger King small vanilla shake", "BURGER KING, Vanilla Shake", r'small'),
    ("*Bottle of lemonade (8 fl oz)", "Beverages, lemonade, frozen concentrate, pink, prepared with water", r'bottle'),
]

PROTEIN = [
    ("Large egg", "Egg, whole, raw, fresh", r'^1 large'),
    ("Glass of whole milk (1 cup)", "Milk, whole, 3.25% milkfat, with added vitamin D", r'^1 cup'),
    ("Peanut butter (2 tbsp)", "Peanut butter, smooth style, with salt (Includes foods for USDA's Food Distribution Program)", r'2 tbsp'),
    ("Almonds (1 oz)", "Nuts, almonds", r'^1 oz'),
    ("Greek yogurt (1 container)", "Yogurt, Greek, plain, nonfat (Includes foods for USDA's Food Distribution Program)", r'container'),
    ("Black beans (1 cup cooked)", "Beans, black, mature seeds, cooked, boiled, without salt", r'^1 cup'),
    ("Lentils (1 cup cooked)", "Lentils, mature seeds, cooked, boiled, without salt", r'^1 cup'),
    ("White rice (1 cup cooked)", "Rice, white, long-grain, regular, enriched, cooked", r'^1 cup'),
    ("Salmon fillet (3 oz cooked)", "Fish, salmon, Atlantic, farmed, cooked, dry heat", r'^3 oz'),
    ("Hamburger patty (3 oz cooked)", "Beef, ground, 80% lean meat / 20% fat, patty, cooked, broiled", r'^3 oz'),
    ("Spaghetti (1 cup cooked)", "Pasta, cooked, enriched, without added salt", r'spaghetti not packed'),
    ("Big Mac", "McDONALD'S, BIG MAC", r'^1 item'),
    ("Medium baked potato", "Potatoes, baked, flesh and skin, without salt", r'potato medium'),
    ("*Canned tuna (1 can, drained)", "Fish, tuna, light, canned in water, drained solids (Includes foods for USDA's Food Distribution Program)", r'^1 can$'),
    ("*Firm tofu (1/2 cup)", "Tofu, firm, prepared with calcium sulfate and magnesium chloride (nigari)", r'0.5 cup'),
    ("*Plain bagel (medium)", "Bagels, plain, enriched, with calcium propionate (includes onion, poppy, sesame)", r'medium'),
    ("10-piece Chicken McNuggets", "McDONALD'S, Chicken McNUGGETS", r'^10 pieces'),
    ("*Roasted peanuts (1 oz)", "Peanuts, all types, dry-roasted, with salt", r'^1 oz'),
]

FRUIT = [  # matched by description prefix; portion regex picks the stated size
    ("Medium banana", "Bananas, raw", r'medium'),
    ("Medium apple", "Apples, raw, with skin", r'medium'),
    ("Medium orange", "Oranges, raw, all commercial varieties", r'^1 fruit'),
    ("Medium pear", "Pears, raw", r'medium'),
    ("Medium peach", "Peaches, yellow, raw", r'medium'),
    ("California avocado", "Avocados, raw, California", r'fruit, without skin'),
    ("Mango", "Mangos, raw", r'^1 fruit'),
    ("*Kiwifruit", "Kiwifruit, green, raw", r'^1 fruit'),
    ("Cup of grapes", "Grapes, red or green (European type, such as Thompson seedless), raw", r'^1 cup'),
    ("Cup of strawberries (halves)", "Strawberries, raw", r'halves'),
    ("*Plum", "Plums, raw", r'^1 fruit'),
    ("Cup of pineapple chunks", "Pineapple, raw, all varieties", r'chunks'),
    ("Wedge of watermelon", "Watermelon, raw", r'wedge'),
    ("Cup of blueberries", "Blueberries, raw", r'^1 cup'),
    ("*Nectarine", "Nectarines, raw", r'medium'),
    ("*Half a grapefruit", "Grapefruit, raw, pink and red, all areas", r'^0.5 fruit'),
    ("*Cup of raspberries", "Raspberries, raw", r'^1 cup'),
    ("*Cup of cherries", "Cherries, sweet, raw", r'^1 cup, with pits'),
]

# ---------- SPORTS ----------
NFL_TIER_B = ['Tennessee Titans', 'Jacksonville Jaguars', 'Houston Texans', 'Cleveland Browns',
              'Detroit Lions', 'Arizona Cardinals', 'Atlanta Falcons', 'Carolina Panthers', 'Cincinnati Bengals',
              'Los Angeles Chargers', 'Minnesota Vikings', 'Buffalo Bills']
NBA_TIER_B = ['Sacramento Kings', 'Baltimore Bullets', 'Atlanta Hawks', 'Portland Trail Blazers',
              'Washington Wizards', 'Seattle SuperSonics', 'Philadelphia Warriors', 'Rochester Royals',
              'St. Louis Hawks', 'Syracuse Nationals', 'Minneapolis Lakers', 'Milwaukee Bucks', 'Denver Nuggets',
              'Toronto Raptors', 'Cleveland Cavaliers', 'Dallas Mavericks', 'Oklahoma City Thunder']

ATHLETES = [
    'LeBron James', 'Tom Brady', 'Serena Williams', 'Lionel Messi', 'Cristiano Ronaldo', 'Michael Jordan',
    'Tiger Woods', 'Simone Biles', 'Usain Bolt', 'Roger Federer', 'Rafael Nadal', 'Novak Djokovic',
    'Stephen Curry', 'Patrick Mahomes', 'Shohei Ohtani', 'Michael Phelps', 'Wayne Gretzky', "Shaquille O'Neal",
    'Caitlin Clark', 'Kylian Mbappé', 'Venus Williams', 'Peyton Manning', 'Derek Jeter', 'Mike Tyson',
    'Magic Johnson', 'Travis Kelce', 'Aaron Rodgers', 'Tony Hawk', 'Katie Ledecky', 'Coco Gauff',
    'David Beckham', 'Kevin Durant', 'Kareem Abdul-Jabbar', 'Jerry Rice', 'Dale Earnhardt Jr.',
    'Mia Hamm', 'Carl Lewis', 'Lindsey Vonn', 'Floyd Mayweather Jr.', 'Sidney Crosby',
    '*Naomi Osaka', '*Carlos Alcaraz', '*Erling Haaland', '*Neymar', '*Giannis Antetokounmpo',
    '*Shaun White', '*Alex Morgan', '*Megan Rapinoe', '*Aaron Judge', '*Joe Burrow', '*Jalen Hurts',
    '*Bryce Harper', '*Nikola Jokić', '*Victor Wembanyama', '*Jon Jones', '*Conor McGregor',
]

# ---------- CELEBRITIES (living people; ages are computed from birth dates) ----------
ACTORS = [
    'Tom Hanks', 'Meryl Streep', 'Leonardo DiCaprio', 'Brad Pitt', 'Angelina Jolie', 'Jennifer Aniston',
    'Denzel Washington', 'Morgan Freeman', 'Tom Cruise', 'Will Smith', 'Julia Roberts', 'Scarlett Johansson',
    'Robert Downey Jr.', 'Dwayne Johnson', 'Zendaya', 'Timothée Chalamet', 'Margot Robbie', 'Ryan Gosling',
    'Keanu Reeves', 'Sandra Bullock', 'Nicole Kidman', 'Johnny Depp', 'Harrison Ford', 'Samuel L. Jackson',
    'Jennifer Lawrence', 'Emma Stone', 'Anne Hathaway', 'Chris Hemsworth', 'Chris Pratt', 'Jack Nicholson',
    'Al Pacino', 'Robert De Niro', 'Clint Eastwood', 'Jackie Chan', 'Jim Carrey', 'Adam Sandler',
    'Will Ferrell', 'Ryan Reynolds', 'Hugh Jackman', 'Halle Berry', 'Jamie Lee Curtis', 'Michael J. Fox',
    'Arnold Schwarzenegger', 'Sylvester Stallone', 'Daniel Radcliffe', 'Emma Watson', 'Tom Holland',
    'Kevin Hart', 'Eddie Murphy', 'Matt Damon', 'Ben Affleck', 'George Clooney', 'Jennifer Lopez',
    'Pedro Pascal', 'Millie Bobby Brown', 'Jenna Ortega',
    '*Viola Davis', '*Cate Blanchett', '*Kate Winslet', '*Florence Pugh', '*Sydney Sweeney',
    '*Julia Louis-Dreyfus', '*Anthony Hopkins', '*Judi Dench', '*Ian McKellen', '*Helen Mirren',
]

MUSICIANS = [
    'Taylor Swift', 'Beyoncé', 'Madonna=Madonna (entertainer)', 'Paul McCartney', 'Mick Jagger', 'Elton John',
    'Dolly Parton', 'Bruce Springsteen', 'Rihanna', 'Lady Gaga', 'Ed Sheeran', 'Adele', 'Justin Bieber',
    'Billie Eilish', 'Ariana Grande', 'Drake=Drake (musician)', 'Eminem', 'Jay-Z', 'Snoop Dogg', 'Bob Dylan',
    'Cher', 'Stevie Wonder', 'Bruno Mars', 'Katy Perry', 'Shakira', 'Bad Bunny', 'Harry Styles',
    'Olivia Rodrigo', 'Sabrina Carpenter', 'Willie Nelson', 'Ringo Starr', 'Mariah Carey', 'Celine Dion',
    'Britney Spears', 'Justin Timberlake', 'Miley Cyrus', 'Selena Gomez', 'Post Malone', 'The Weeknd',
    'Dua Lipa', 'Garth Brooks', 'Shania Twain', 'Barbra Streisand', 'Jon Bon Jovi', 'Kendrick Lamar',
    'Lionel Richie', 'Billy Joel', 'Usher=Usher (musician)', 'Alicia Keys', 'Pink=Pink (singer)',
    '*Chappell Roan', '*Lizzo', '*Kelly Clarkson', '*Carrie Underwood', '*Luke Combs', '*Morgan Wallen',
    '*Doja Cat', '*Nicki Minaj', '*Neil Diamond', '*Smokey Robinson',
]

PUBLIC_FIGURES = [
    'Oprah Winfrey', 'Elon Musk', 'Bill Gates', 'Jeff Bezos', 'Mark Zuckerberg', 'Warren Buffett',
    'Martha Stewart', 'Kim Kardashian', 'Kylie Jenner', 'MrBeast', 'Ellen DeGeneres', 'Jimmy Fallon',
    'David Letterman', 'Gordon Ramsay', 'Simon Cowell', '*Tim Cook', 'Barack Obama', 'Michelle Obama',
    'Bill Clinton', 'Hillary Clinton', 'Joe Biden', 'Donald Trump', 'George W. Bush', 'Pope Leo XIV',
    'King Charles III=Charles III', 'Prince William=William, Prince of Wales', 'Prince Harry=Prince Harry, Duke of Sussex',
    'Dalai Lama=14th Dalai Lama', 'Malala Yousafzai', 'Greta Thunberg', 'Neil deGrasse Tyson', 'Bill Nye',
    'David Attenborough', 'Stephen Colbert', 'Conan O\'Brien', 'Jimmy Kimmel', 'Kamala Harris',
    'Taylor Sheridan', 'Steve Harvey', 'Guy Fieri', 'Rachael Ray', 'Dr. Phil=Phil McGraw',
    '*Steve Wozniak', '*Judge Judy=Judy Sheindlin', '*Anderson Cooper', '*Tucker Carlson',
    '*Sam Altman', '*Jensen Huang', '*Paris Hilton', '*Kris Jenner', '*Ina Garten', '*Alex Trebek',
]

# ---------- MONEY ----------
REVENUE_TIER_A = ['Walmart', 'Amazon', 'Apple', 'UnitedHealth', 'CVS Health', 'Berkshire Hathaway', 'Alphabet',
                  'ExxonMobil', 'Toyota', 'Microsoft', 'Volkswagen', 'Shell', 'Costco', 'Samsung',
                  'JPMorgan Chase', 'Chevron', 'Ford',
                  'General Motors', 'Home Depot', 'Walgreens', 'Meta', 'Verizon', 'BP', 'Mercedes-Benz',
                  'Kroger', 'Bank of America', 'Foxconn',
                  'Huawei', 'Nvidia', 'Citigroup', 'Honda', 'Target', 'TotalEnergies', 'Trafigura',
                  'Vitol', 'AT&T', 'Comcast', 'Centene']

COMPANIES = [  # Wikipedia titles; value = years since founding (calendar years)
    'Coca-Cola=The Coca-Cola Company', 'Ford=Ford Motor Company', 'Apple=Apple Inc.', 'Microsoft',
    'Amazon=Amazon (company)', 'Google', 'Walmart', "McDonald's", 'Disney=The Walt Disney Company',
    'Nike=Nike, Inc.', 'Starbucks', 'IBM', 'Harley-Davidson', "Levi's=Levi Strauss & Co.",
    'Hershey=The Hershey Company', 'Johnson & Johnson', 'Procter & Gamble', 'Nintendo', 'Sony',
    'Toyota', 'Samsung', 'Lego=The Lego Group', 'IKEA', 'Netflix', 'Meta (Facebook)=Meta Platforms',
    'Tesla=Tesla, Inc.', 'Nvidia', 'Intel', 'Boeing', 'Mattel', 'Hasbro',
    'Target=Target Corporation', 'Costco', 'The Home Depot', 'eBay', 'Spotify', 'Uber', 'Airbnb',
    'YouTube', 'Burger King', 'KFC', 'Subway=Subway (restaurant)', "Domino's=Domino's", 'Pizza Hut',
    "Wendy's", 'Taco Bell', "Dunkin'=Dunkin' Donuts", 'Chick-fil-A', 'In-N-Out Burger', 'General Motors',
    'Kellogg\'s=Kellogg Company', 'Heinz=H. J. Heinz Company', 'Goodyear=Goodyear Tire and Rubber Company',
    'Crayola', 'Hallmark Cards', 'Adidas', 'Ferrari',
    '*Ben & Jerry\'s', '*Colgate-Palmolive', '*Hewlett-Packard', '*Oracle Corporation', '*PayPal',
    '*Instagram', '*Pixar', '*Warner Bros.',
]

# ---------- HISTORY ----------
HISTORIC_PEOPLE = [
    'Abraham Lincoln', 'George Washington', 'Albert Einstein', 'Isaac Newton', 'William Shakespeare',
    'Wolfgang Amadeus Mozart', 'Ludwig van Beethoven', 'Napoleon', 'Queen Victoria', 'Elizabeth II',
    'Martin Luther King Jr.', 'John F. Kennedy', 'Marilyn Monroe', 'Elvis Presley', 'Michael Jackson',
    'Princess Diana=Diana, Princess of Wales', 'Mahatma Gandhi', 'Nelson Mandela', 'Winston Churchill',
    'Charles Darwin', 'Marie Curie', 'Thomas Edison', 'Benjamin Franklin', 'Frida Kahlo', 'Vincent van Gogh',
    'Pablo Picasso', 'Walt Disney', 'Steve Jobs', 'Babe Ruth', 'Muhammad Ali', 'Kobe Bryant', 'John Lennon',
    'Freddie Mercury', 'Amelia Earhart', 'Anne Frank', 'Helen Keller', 'Rosa Parks', 'Franklin D. Roosevelt',
    'Ronald Reagan', 'Jimmy Carter', 'Mother Teresa', 'Mark Twain', 'Ernest Hemingway', 'Jane Austen',
    'Edgar Allan Poe', 'Bruce Lee', 'Neil Armstrong', 'Stephen Hawking', 'Audrey Hepburn', 'Charlie Chaplin',
    'Agatha Christie', 'Johnny Cash', 'Prince=Prince (musician)', 'Whitney Houston', 'Tupac Shakur',
    'Kurt Cobain', 'Jimi Hendrix', 'Ruth Bader Ginsburg', 'Theodore Roosevelt', 'Malcolm X', 'Pelé',
    'Fred Rogers', 'Bob Marley', 'Frank Sinatra', 'Julia Child', 'Robin Williams', 'Betty White',
    'Jackie Robinson', 'Sally Ride', 'Steve Irwin', 'Elizabeth Taylor', 
    '*Galileo Galilei', '*Charles Dickens', '*Johann Sebastian Bach', '*Sigmund Freud', '*Nikola Tesla',
    '*Florence Nightingale', '*Leo Tolstoy', '*Alexander Hamilton', '*Thomas Jefferson', '*Harriet Beecher Stowe',
]

PRESIDENTS = [
    'George Washington', 'John Adams', 'Thomas Jefferson', 'James Madison', '*James Monroe', '*John Quincy Adams',
    'Andrew Jackson', '*Martin Van Buren', '*William Henry Harrison', '*John Tyler', '*James K. Polk',
    '*Zachary Taylor', '*Millard Fillmore', '*Franklin Pierce', '*James Buchanan', 'Abraham Lincoln',
    '*Andrew Johnson', 'Ulysses S. Grant', '*Rutherford B. Hayes', '*James A. Garfield', '*Chester A. Arthur',
    '*Grover Cleveland', '*Benjamin Harrison', '*William McKinley', 'Theodore Roosevelt', '*William Howard Taft',
    'Woodrow Wilson', '*Warren G. Harding', '*Calvin Coolidge', 'Herbert Hoover', 'Franklin D. Roosevelt',
    'Harry S. Truman', 'Dwight D. Eisenhower', 'John F. Kennedy', 'Lyndon B. Johnson', 'Richard Nixon',
    'Gerald Ford', 'Jimmy Carter', 'Ronald Reagan', 'George H. W. Bush', 'Bill Clinton', 'George W. Bush',
    'Barack Obama', 'Donald Trump', 'Joe Biden',
]

EVENTS = [  # Wikipedia titles; value = calendar years since the event (puzzle year − event year)
    'Moon landing (Apollo 11)=Apollo 11', 'Sinking of the Titanic', 'Fall of the Berlin Wall',
    'Attack on Pearl Harbor', 'September 11 attacks', 'Assassination of John F. Kennedy',
    'D-Day=Normandy landings', 'Boston Tea Party', 'Chernobyl disaster', 'Woodstock',
    'Gettysburg Address', 'Emancipation Proclamation', 'Louisiana Purchase', 'Wall Street Crash of 1929',
    'Atomic bombing of Hiroshima=Atomic bombings of Hiroshima and Nagasaki', 'First iPhone release=IPhone (1st generation)',
    'Sputnik launch=Sputnik 1', 'Great Chicago Fire', '1906 San Francisco earthquake', 'Hurricane Katrina',
    'Fall of Saigon', '"I Have a Dream" speech=I Have a Dream', 'Brown v. Board of Education',
    'Space Shuttle Challenger disaster', '1980 eruption of Mount St. Helens', 'First Super Bowl=Super Bowl I',
    'First modern Olympics=1896 Summer Olympics', 'Wright brothers\' first flight=Wright Flyer',
    'The Beatles on The Ed Sullivan Show=The Beatles\' appearances on The Ed Sullivan Show',
    'Live Aid', 'Opening of Ellis Island=Ellis Island', 'Battle of Gettysburg',
    'Signing of the U.S. Constitution=Constitution of the United States', 'Lewis and Clark Expedition',
    'Transcontinental Railroad completion=First transcontinental railroad', 'Pony Express',
    'Release of Star Wars=Star Wars (film)', 'Launch of Facebook=Facebook', 'Y2K bug=Year 2000 problem',
    'Watergate break-in=Watergate scandal', 'Montgomery bus boycott', 'Columbus reaches the Americas=Voyages of Christopher Columbus',
    'Signing of the Magna Carta=Magna Carta', 'Storming of the Bastille', 'Apollo 13',
    '*Cuban Missile Crisis', '*Berlin Airlift', '*Dust Bowl', '*Battle of the Alamo', '*Salem witch trials',
]

# ---------- LANDMARKS ----------
STRUCTURES = [  # heights (Wikidata P2048) and years since opening
    'Eiffel Tower', 'Statue of Liberty', 'Empire State Building', 'Burj Khalifa', 'Great Pyramid of Giza',
    'Space Needle', 'Gateway Arch', 'Washington Monument', 'Leaning Tower of Pisa', 'Big Ben',
    'Taj Mahal', 'Christ the Redeemer=Christ the Redeemer (statue)', 'CN Tower', 'One World Trade Center',
    'Willis Tower', '*Petronas Towers', 'Shanghai Tower', 'Tokyo Skytree', 'Sydney Opera House',
    'Golden Gate Bridge', 'Colosseum', "St. Peter's Basilica", 'Chrysler Building',
    'Arc de Triomphe', 'Taipei 101', 'The Shard', 'Lincoln Memorial',
    'Brooklyn Bridge', 'Hoover Dam', 'Mount Rushmore', 'Hollywood Sign', 'Tower Bridge', 'London Eye',
    'Disneyland', 'Walt Disney World', 'Grand Central Terminal', 'White House', 'U.S. Capitol=United States Capitol',
    'Fenway Park', 'Wrigley Field', 'Louvre Pyramid', 'Panama Canal', 'Alcatraz=Alcatraz Island',
    'Las Vegas Sphere=Sphere (venue)', 'Stonehenge', 'Kremlin=Moscow Kremlin', 'Machu Picchu', 'Rockefeller Center', 'Times Square',
    'Hagia Sophia', 'Parthenon', 'Acropolis=Acropolis of Athens', 'Buckingham Palace',
    '*Fernsehturm Berlin', '*Seattle Great Wheel', '*Stratosphere=The Strat',
    '*Transamerica Pyramid', '*Atomium', '*Oriental Pearl Tower', '*Ostankino Tower',
    '*Jefferson Memorial',
]

MOUNTAINS = [
    'Mount Everest', 'K2', 'Denali', 'Mount Kilimanjaro', 'Mont Blanc', 'Matterhorn', 'Mount Fuji',
    'Mount Rainier', 'Mount Whitney', '*Aconcagua', '*Mount Elbrus', 'Mount Olympus', 'Pikes Peak',
    'Mount St. Helens', 'Mount Vesuvius', 'Mount Etna', 'Ben Nevis', '*Mount Kenya', 'Mount Hood',
    '*Mount Shasta', 'Mount Washington=Mount Washington (New Hampshire)', 'Mauna Kea', 'Table Mountain',
    '*Mount Sinai', '*Mount Kosciuszko', 'Mount Ararat', '*Mount Cook=Aoraki / Mount Cook', 'Kangchenjunga', '*Longs Peak', 'Grand Teton', '*Mount Mitchell', 'Half Dome', 'Mauna Loa',
    '*Annapurna=Annapurna Massif', '*Vinson Massif', '*Mount Logan', '*Popocatépetl', '*Pico de Orizaba',
    '*Eiger', '*Zugspitze', '*Mount Teide', '*Lhotse', '*Nanga Parbat', '*Mount Baker', '*Mount Elbert',
]

# ---------- ANIMALS: AnAge 'Genus species' keys ----------
ANIMALS = [
    'African elephant=Loxodonta africana', 'Asian elephant=Elephas maximus', 'Chimpanzee=Pan troglodytes',
    'Gorilla=Gorilla gorilla', 'Orangutan=Pongo pygmaeus', 'Lion=Panthera leo', 'Tiger=Panthera tigris',
    'Leopard=Panthera pardus', 'Cheetah=Acinonyx jubatus', 'Brown bear=Ursus arctos',
    'Polar bear=Ursus maritimus', 'Giant panda=Ailuropoda melanoleuca', 'Gray wolf=Canis lupus',
    'Domestic cat=Felis catus', 'Horse=Equus caballus', 'Donkey=Equus asinus', 'Cow=Bos taurus',
    'Pig=Sus scrofa', 'Sheep=Ovis aries', 'Goat=Capra hircus', 'Giraffe=Giraffa camelopardalis',
    'Hippopotamus=Hippopotamus amphibius', 'Plains zebra=Equus burchellii', 'Red kangaroo=Macropus rufus',
    'Koala=Phascolarctos cinereus', 'Bottlenose dolphin=Tursiops truncatus', 'Killer whale=Orcinus orca',
    'House mouse=Mus musculus', 'Brown rat=Rattus norvegicus', 'Rabbit=Oryctolagus cuniculus',
    'Golden hamster=Mesocricetus auratus', 'Guinea pig=Cavia porcellus', 'Red fox=Vulpes vulpes',
    'Raccoon=Procyon lotor', 'Gray squirrel=Sciurus carolinensis', 'American beaver=Castor canadensis',
    'Moose=Alces alces', 'White-tailed deer=Odocoileus virginianus', 'American bison=Bison bison',
    'Camel=Camelus dromedarius', 'Bald eagle=Haliaeetus leucocephalus', 'Ostrich=Struthio camelus',
    'Emperor penguin=Aptenodytes forsteri', 'Chicken=Gallus gallus', 'Barn owl=Tyto alba',
    'African grey parrot=Psittacus erithacus', 'Galápagos tortoise=Chelonoidis nigra',
    'American alligator=Alligator mississippiensis', 'Nile crocodile=Crocodylus niloticus',
    'Komodo dragon=Varanus komodoensis', 'Goldfish=Carassius auratus', 'Bowhead whale=Balaena mysticetus',
    'Humpback whale=Megaptera novaeangliae', 'Blue whale=Balaenoptera musculus', 'Rhinoceros (white)=Ceratotherium simum',
    'Sloth (two-toed)=Choloepus didactylus', 'Mountain goat=Oreamnos americanus', 'Walrus=Odobenus rosmarus',
    'Harbor seal=Phoca vitulina', 'Sea otter=Enhydra lutris', 'Flamingo=Phoenicopterus ruber',
    'Mute swan=Cygnus olor', 'Canada goose=Branta canadensis', 'Mallard duck=Anas platyrhynchos',
    'Peregrine falcon=Falco peregrinus', 'Great horned owl=Bubo virginianus', 'Hedgehog=Erinaceus europaeus', '*Jaguar=Panthera onca', '*Cougar=Puma concolor', '*Hyena (spotted)=Crocuta crocuta',
    '*Wolverine=Gulo gulo', '*Platypus=Ornithorhynchus anatinus', '*Tasmanian devil=Sarcophilus harrisii',
    '*Capybara=Hydrochoerus hydrochaeris', '*Llama=Lama glama', '*Reindeer=Rangifer tarandus',
    '*Skunk=Mephitis mephitis', '*Armadillo=Dasypus novemcinctus', '*Bat (little brown)=Myotis lucifugus',
    '*Green sea turtle=Chelonia mydas', '*Box turtle=Terrapene carolina', '*Gila monster=Heloderma suspectum',
    '*Bullfrog=Lithobates catesbeianus', '*Axolotl=Ambystoma mexicanum', '*Lobster (American)=Homarus americanus',
]

NBA_DEFUNCT = ['Baltimore Bullets', 'Philadelphia Warriors', 'Rochester Royals', 'St. Louis Hawks',
               'Syracuse Nationals', 'Minneapolis Lakers', 'Seattle SuperSonics', 'Washington Bullets']

FRANCHISES = [  # years since founding (Wikidata inception); 'Label=Wikipedia title'
    'Green Bay Packers', 'Chicago Bears', 'Dallas Cowboys', 'New England Patriots', 'Pittsburgh Steelers',
    'New York Giants', 'Kansas City Chiefs', 'San Francisco 49ers', 'Philadelphia Eagles', 'Miami Dolphins',
    'Denver Broncos', 'Seattle Seahawks', 'Baltimore Ravens', 'Las Vegas Raiders', 'Buffalo Bills',
    'Detroit Lions', 'Minnesota Vikings', 'New Orleans Saints', 'Boston Celtics', 'Los Angeles Lakers',
    'Chicago Bulls', 'Golden State Warriors', 'Miami Heat', 'New York Knicks', 'San Antonio Spurs',
    'New York Yankees', 'Boston Red Sox', 'Chicago Cubs', 'Los Angeles Dodgers', 'St. Louis Cardinals',
    'San Francisco Giants', 'Atlanta Braves', 'Houston Astros', 'Seattle Mariners', 'Montreal Canadiens',
    'Toronto Maple Leafs', 'Boston Bruins', 'New York Rangers', 'Chicago Blackhawks', 'Detroit Red Wings',
    'Vegas Golden Knights', 'Pittsburgh Penguins',
    '*Houston Texans', '*Carolina Panthers', '*Jacksonville Jaguars', '*Toronto Raptors', '*Dallas Mavericks',
    '*Toronto Blue Jays', '*Miami Marlins', '*Colorado Rockies', '*Arizona Diamondbacks', '*Tampa Bay Rays',
    '*Memphis Grizzlies', '*Orlando Magic', '*Charlotte Hornets', '*Seattle Kraken', '*Nashville Predators',
]
MLB_TIER_B = ['Arizona Diamondbacks', 'Florida/Miami Marlins', 'Miami Marlins', 'Toronto Blue Jays', 'Kansas City Royals',
              'Minnesota Twins', 'Cleveland Guardians', 'Chicago White Sox', 'Baltimore Orioles', 'Washington Nationals',
              'Texas Rangers', 'Atlanta Braves', 'Cincinnati Reds', 'Pittsburgh Pirates', 'Houston Astros', 'Detroit Tigers']

REVENUE_TIER_B = ['Saudi Aramco', 'Cardinal Health', 'McKesson', 'Cigna', 'Glencore', 'Centene', 'Elevance Health',
                  'Stellantis', 'Foxconn', 'Vitol', 'Cencora', 'Sinopec', 'PetroChina', 'China State Construction',
                  'State Grid', 'BYD', 'Allianz', 'AXA', 'Hyundai', 'BMW', 'Phillips 66', 'Marathon Petroleum',
                  'Valero Energy', 'Fannie Mae', 'Wells Fargo', 'Goldman Sachs']
WORLD_SERIES_LABELS = {'Houston Colt Astros': 'Houston Astros', 'Philadelphia Athletics': 'Athletics',
                       'Red Sox': 'Boston Red Sox', 'Kansas City Athletics': 'Athletics'}
