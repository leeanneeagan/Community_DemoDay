module.exports = {
  getIndex: (req, res) => {
    res.render("index.ejs");
  },
  
  getGuidelines: (req, res) => {
  res.render("guidelines.ejs", { user: req.user });
},
};
